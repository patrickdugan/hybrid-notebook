// IX-40a Stage C: generic supplied-grid functionals only.
#include "../../ix39a_integrated_pipeline/ix40a_parent_adapter.inc"
using FInt=int64_t;
using FVec=vector<FInt>;
struct Level{int n;vector<int> slopes,next;};
struct FieldPlan{int n,axis;vector<Level> levels;FVec coefficients,field;};
struct FResult{vector<Box> boxes;vector<Z> centers;bool fallback=false;};
struct FusionRule{int density=1001,ratio=0,kfrac=0,horizon=1;};
struct Trial{Report parent;FResult fused;bool used=false;int64_t ns=0;};
FusionRule parseRule(char**argv){return {stoi(argv[2]),stoi(argv[3]),stoi(argv[4]),stoi(argv[5])};}
bool selectFusion(const Batch&b,const FusionRule&r){
 auto h=hfeatures(b);return h.density>=r.density&&h.ratio>=r.ratio&&
  int64_t(1000)*b.proto.raw.size()>=int64_t(r.kfrac)*b.proto.L&&int(b.masks.size())>=r.horizon;
}
int oddInverse(int a,int m){for(int u=1;u<m;u+=2)if((a*u&(m-1))==1)return u;throw runtime_error("inverse");}
pair<int,int> rawFold(int m,int r){if(m==2)return {0,r?-1:1};r=min(r,m-r);if(r==m/4)return {-1,0};return r>m/4?pair<int,int>{m/2-r,-1}:pair<int,int>{r,1};}
vector<Level> makeLevels(int n,vector<int> slopes){
 vector<Level> out;
 for(;;){
  Level l{n,move(slopes),{}};slopes.clear();
  if(n<=4){out.push_back(move(l));return out;}
  int h=n/2;vector<int> idx(h,-1);l.next.resize(l.slopes.size());
  for(size_t j=0;j<l.slopes.size();j++){
   int v=l.slopes[j]&(h-1);
   if(idx[v]<0){idx[v]=slopes.size();slopes.push_back(v);}
   l.next[j]=idx[v];
  }
  out.push_back(move(l));n=h;
 }
}
// Scatter only at leaves; one child buffer per recursion level and parity loop.
void pullback(FieldPlan&plan,size_t lev,const FVec&c,int ox,int oy,int stride){
 const auto&l=plan.levels[lev];int n=l.n;
 if(n<=4){
  for(int y=0;y<n;y++)for(int x=0;x<n;x++){
   FInt z=0;
   for(size_t j=0;j<l.slopes.size();j++)z+=c[j*n+((x+l.slopes[j]*y)&(n-1))];
   plan.field[ox+x*stride+plan.n*(oy+y*stride)]=z;
  }
  return;
 }
 int h=n/2;FVec child(size_t(h)*plan.levels[lev+1].slopes.size());
 for(int f=0;f<2;f++)for(int e=0;e<2;e++){
  fill(child.begin(),child.end(),0);
  for(size_t j=0;j<l.slopes.size();j++){
   auto* dst=child.data()+size_t(l.next[j])*h;
   const auto* src=c.data()+j*n;int off=e+l.slopes[j]*f;
   for(int r=0;r<h;r++)dst[r]+=src[(2*r+off)&(n-1)];
  }
  pullback(plan,lev+1,child,ox+e*stride,oy+f*stride,2*stride);
 }
}
FResult runFusion(const Batch&b,const Rule&parentRule){
 Case c=b.proto;need(!c.prob,"generic-only arm");Context x(c);
 // Parent bound for the cached transpose is computed before any histogram.
 // Its shell guard includes the quantized cosine operand. Further field/query
 // bounds are checked against actual cache coefficients before normalization.
 auto fallback=[&](){FResult f;f.fallback=true;auto p=execute(b,-1,-1,parentRule);f.boxes=move(p.boxes);return f;};
 if(x.bound>(Z(1)<<63)-1)return fallback();
 Engine<FInt> e(x);auto cache=e.build();Z B=0;
 for(auto&v:cache){Z m=0;for(auto&[j,a]:v)m=maxz(m,az(Z(a)));B+=m;}
 for(auto&q:c.q)if(B*q.H+az(Z(q.dc))*x.Q>(Z(1)<<63)-1)return fallback();
 map<pair<int,int>,map<int,FVec>> groups;
 for(size_t i=0;i<cache.size();i++){
  const auto&d=b.masks[0].d[i];int m=d.M,axis=(d.a&1)?0:1,u=axis?d.b:d.a,v=axis?d.a:d.b,t=(v*oddInverse(u,m))&(m-1);
  auto&dst=groups[{m,axis}][t];if(dst.empty())dst.resize(m);
  FVec coef(max(1,m/4));for(auto&[j,a]:cache[i]){need(j>=0&&j<int(coef.size()),"cache index");coef[j]=a;}
  for(int r=0;r<m;r++){auto[k,s]=rawFold(m,(u*r)&(m-1));if(s)dst[r]+=s*coef[k];}
 }
 vector<FieldPlan> fields;fields.reserve(groups.size());
 for(auto&[key,slopes]:groups){
  FieldPlan p{key.first,key.second,{},{},{}};
  vector<int> t;for(auto&[s,v]:slopes){t.push_back(s);p.coefficients.insert(p.coefficients.end(),v.begin(),v.end());}
  p.levels=makeLevels(p.n,move(t));p.field.resize(size_t(p.n)*p.n);
  pullback(p,0,p.coefficients,0,0,1);fields.push_back(move(p));
 }
 FResult out;
 for(size_t j=0;j<c.q.size();j++){
  const auto&q=c.q[j];const auto&m=b.masks[j];FInt z=0;
  for(const auto&g:fields)for(auto pt:m.p){
   int X=(g.axis?pt.y:pt.x)&(g.n-1),Y=(g.axis?pt.x:pt.y)&(g.n-1);
   z+=g.field[X+g.n*Y];
  }
  z=FInt(m.sign)*z+FInt(q.dc)*x.Q;
  out.centers.push_back(Z(z));out.boxes.push_back(e.cert(z,q));
 }
 return out;
}
vector<Z> centerReference(const Batch&b,const Ref&r){
 Case c=b.proto;for(size_t j=0;j<c.q.size();j++)c.q[j].h=r.hist[j];
 Context x(c);Engine<Z>e(x);vector<Z> out;
 for(auto&q:c.q)out.push_back(e.forward(q,false).first);
 return out;
}
void checkBoxes(const Batch&b,const Ref&r,const vector<Box>&boxes){
 need(boxes.size()==r.boxes.size(),"box count");
 for(size_t j=0;j<boxes.size();j++){
  auto&a=boxes[j];auto&v=r.boxes[j];need(a.first<=v.first&&a.second>=v.second&&a.first<=a.second&&100*(a.second-a.first)<=S*b.proto.q[j].D,"fused containment/radius");
 }
}
int main(int argc,char**argv){try{
 int reps=argc>1?stoi(argv[1]):3;need(reps>=1&&reps<=7&&(argc==2||argc==6),"args");
 bool confirm=argc==6;FusionRule rule;if(confirm)rule=parseRule(argv);
 Rule parentRule{0,4000,0,50,0,0};
 Batch b;while(readBatch(b)){
  need(!b.proto.prob,"generic inputs only");auto r=reference(b);auto centers=centerReference(b,r);auto hf=hfeatures(b);
  cout<<"C "<<b.proto.id<<' '<<b.proto.L<<' '<<b.proto.raw.size()<<' '<<b.proto.q.size()<<' '<<hf.density<<' '<<hf.ratio<<'\n';
  for(size_t j=0;j<r.boxes.size();j++)cout<<"R "<<b.proto.id<<' '<<j<<' '<<r.boxes[j].first<<' '<<r.boxes[j].second<<' '<<S*b.proto.q[j].D<<'\n';
  int n=confirm?3:2;
  for(int rep=0;rep<reps;rep++)for(int k=0;k<n;k++){
   int a=(rep+k)%n;rootcache.clear();Trial t;auto start=clockx::now();
   t.used=(a==1)||(a==2&&selectFusion(b,rule));
   if(t.used)t.fused=runFusion(b,parentRule);else t.parent=execute(b,-1,-1,parentRule);
   rootcache.clear();t.ns=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-start).count();
   const auto&boxes=t.used?t.fused.boxes:t.parent.boxes;
   if(t.used){
    need(!t.fused.fallback,"unexpected fused overflow fallback on generic cohort");
    need(t.fused.centers==centers,"integer center mismatch");
    checkBoxes(b,r,boxes);
   }else verify(b,r,t.parent);
   cout<<"T "<<b.proto.id<<' '<<rep<<' '<<a<<' '<<t.ns<<' '<<t.used<<'\n';
   for(size_t j=0;j<boxes.size();j++)cout<<"B "<<b.proto.id<<' '<<rep<<' '<<a<<' '<<j<<' '<<boxes[j].first<<' '<<boxes[j].second<<'\n';
  }cout.flush();
 }
}catch(const exception&e){cerr<<e.what()<<'\n';return 1;}}

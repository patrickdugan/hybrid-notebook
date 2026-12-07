// IX-42: generic signed dyadic grid functionals; no recovery-labelled workloads.
#include "../ix40a_fused_adjoint_pilot/stage_c/ix42_adapter.inc"
#include <memory>
#include <random>
#include <limits>
using namespace std;
const Rule parentPolicy{0,4000,0,50,0,0};
const FusionRule batchPolicy{250,0,125,2}; // frozen IX-40a Stage C hosted policy
const Z max64=(Z(1)<<63)-1;
struct Operator {int L;vector<Dir> dirs;vector<Raw> raw;int64_t W=0;};
bool equalOperator(const Operator&a,const Operator&b){
 if(a.L!=b.L||a.dirs.size()!=b.dirs.size()||a.raw.size()!=b.raw.size()||a.W!=b.W)return false;
 for(size_t i=0;i<a.dirs.size();i++){
  auto x=a.dirs[i],y=b.dirs[i];
  if(x.M!=y.M||x.a!=y.a||x.b!=y.b||a.raw[i].M!=b.raw[i].M||a.raw[i].w!=b.raw[i].w)return false;
 }return true;
}
Operator makeOperator(int L,string shape,int seed,int version){
 Operator o{L,{}, {},0};mt19937 dseed(unsigned(seed)+98231u),wseed(unsigned(seed)+17389u+unsigned(version)*7919u);
 auto append=[&](int m,int a,int b){
  int u=1+2*int(dseed()%(m/2));o.dirs.push_back({m,a*u&(m-1),b*u&(m-1)});
  Raw r;r.M=m;r.w.resize(max(1,m/4));for(auto&v:r.w){v=1+wseed()%31;o.W+=v;}o.raw.push_back(move(r));
 };
 auto full=[&](int m){for(int t=0;t<m;t++)append(m,1,t);for(int t=0;t<m;t+=2)append(m,t,1);};
 if(shape=="full")full(L);
 else if(shape=="mixed")for(int m=2;m<=L;m*=2)full(m);
 else if(shape=="cluster")for(int t=0;t<L;t+=4)append(L,1,t);
 else if(shape=="few")for(int t=0;t<8;t++)append(L,1,int(dseed()%L));
 else throw runtime_error("shape");
 append(L,3,3); // repeated normalized slope in the full/mixed charts
 need(o.W>0&&o.W<=100000000&&o.raw.size()<=1600,"operator cap");
 return o;
}
Batch makeBatch(const Operator&o,string geom,int seed,int epoch,int nq){
 Batch b;auto&c=b.proto;c.id=to_string(epoch);c.L=o.L;c.prob=false;c.raw=o.raw;
 int L=o.L;mt19937 r(unsigned(seed)+130003u+unsigned(epoch)*104729u);
 for(int j=0;j<nq;j++){
  RadCase m;m.L=L;m.id=to_string(epoch)+"-"+to_string(j);m.sign=j%2?-1:1;m.d=o.dirs;
  string g=geom=="vary"?(epoch%8<4?"dense":"sparse"):geom;
  vector<char> seen(L*L);if(g=="dense"){for(int i=0;i<L*L;i++)if(r()>>31)seen[i]=1;}
  else if(g=="sparse"){for(int k=0;k<L;){int i=r()%(L*L);if(!seen[i]){seen[i]=1;k++;}}}
  else if(g=="rectangle"){int x=r()%L,y=r()%L;for(int i=0;i<L/2;i++)for(int k=0;k<L/2;k++)seen[((x+i)&(L-1))+L*((y+k)&(L-1))]=1;}
  else throw runtime_error("geometry");
  for(int i=0;i<L*L;i++)if(seen[i])m.p.push_back({i%L,i/L,1});
  int64_t H=m.p.size();Query q;q.H=H;q.dc=0;q.D=Z(o.W)*max<int64_t>(1,H);c.q.push_back(move(q));b.masks.push_back(move(m));
 }return b;
}
struct Persistent {
 Operator op;
 Case meta;
 unique_ptr<Context> ctx;
 vector<FieldPlan> fields;
 Z bound;
 explicit Persistent(const Operator&o):op(o),bound(0){
  meta.L=o.L;meta.prob=false;meta.raw=o.raw;Query q;q.H=int64_t(o.L)*o.L;q.dc=0;q.D=Z(o.W)*q.H;meta.q.push_back(q);
  rootcache.clear();ctx=make_unique<Context>(meta);need(ctx->bound<=max64,"shell overflow");
  Engine<FInt> e(*ctx);auto cache=e.build();
  for(auto&v:cache){Z m=0;for(auto&[j,a]:v)m=maxz(m,az(Z(a)));bound+=m;}
  need(bound*q.H<=max64,"field overflow");
  map<pair<int,int>,map<int,FVec>> groups;
  for(size_t i=0;i<cache.size();i++){
   auto d=o.dirs[i];int m=d.M,axis=(d.a&1)?0:1,u=axis?d.b:d.a,v=axis?d.a:d.b,t=(v*oddInverse(u,m))&(m-1);
   auto&dst=groups[{m,axis}][t];if(dst.empty())dst.resize(m);
   FVec coef(max(1,m/4));for(auto&[j,a]:cache[i]){need(j>=0&&j<int(coef.size()),"cache index");coef[j]=a;}
   for(int r=0;r<m;r++){auto[k,s]=rawFold(m,(u*r)&(m-1));if(s)dst[r]+=s*coef[k];}
  }
  for(auto&[key,slopes]:groups){
   FieldPlan p{key.first,key.second,{},{},{}};
   vector<int> t;for(auto&[s,v]:slopes){t.push_back(s);p.coefficients.insert(p.coefficients.end(),v.begin(),v.end());}
   p.levels=makeLevels(p.n,move(t));p.field.resize(size_t(p.n)*p.n);
   pullback(p,0,p.coefficients,0,0,1);fields.push_back(move(p));
  }
  rootcache.clear(); // ctx retains its own quantized roots and error scalar, not the rootcache
 }
 FResult solve(const Operator&o,const Batch&b)const{
  need(equalOperator(op,o)&&!b.proto.prob&&b.proto.L==op.L&&b.proto.raw.size()==op.raw.size(),"stale operator");
  for(size_t i=0;i<op.raw.size();i++)need(b.proto.raw[i].M==op.raw[i].M&&b.proto.raw[i].w==op.raw[i].w,"stale coefficients");
  Engine<FInt> e(*ctx);FResult out;
  for(size_t j=0;j<b.masks.size();j++){
   auto&m=b.masks[j];auto&q=b.proto.q[j];need(m.d.size()==op.dirs.size()&&m.L==op.L&&(m.sign==1||m.sign==-1),"query metadata");
   for(size_t i=0;i<m.d.size();i++){auto a=m.d[i],v=op.dirs[i];need(a.M==v.M&&a.a==v.a&&a.b==v.b,"stale direction");}
   need(q.H==int64_t(m.p.size())&&q.H<=int64_t(op.L)*op.L&&q.dc==0&&q.D==Z(op.W)*max<int64_t>(1,q.H),"query domain");
   need(ctx->error*q.H*512<=S*q.D&&bound*q.H<=max64,"query guard");
   FInt z=0;
   for(const auto&g:fields)for(auto pt:m.p){
    int X=(g.axis?pt.y:pt.x)&(g.n-1),Y=(g.axis?pt.x:pt.y)&(g.n-1);
    z+=g.field[X+g.n*Y];
   }
   z*=m.sign;out.centers.push_back(Z(z));out.boxes.push_back(e.cert(z,q));
  }return out;
 }
};
void controls(){
 auto o=makeOperator(16,"full",127,0);auto b=makeBatch(o,"dense",127,0,2);Persistent cache(o);
 auto a=cache.solve(o,b);auto r=reference(b);need(a.centers==centerReference(b,r),"control center");checkBoxes(b,r,a.boxes);
 auto changed=makeOperator(16,"full",127,1);need(!equalOperator(o,changed),"refresh expected");
 bool bad=false;try{cache.solve(changed,makeBatch(changed,"dense",127,1,2));}catch(const exception&){bad=true;}need(bad,"stale cache control");
 auto wrong=b;wrong.masks[0].d[0].b^=1;bad=false;try{cache.solve(o,wrong);}catch(const exception&){bad=true;}need(bad,"direction control");
 wrong=b;wrong.proto.q[0].D+=1;bad=false;try{cache.solve(o,wrong);}catch(const exception&){bad=true;}need(bad,"precision domain control");
 wrong=b;wrong.proto.raw[0].w[0]+=1;bad=false;try{cache.solve(o,wrong);}catch(const exception&){bad=true;}need(bad,"coefficient control");
 auto e=makeBatch(o,"dense",127,1,2);auto out=cache.solve(o,e);auto er=reference(e);need(out.centers==centerReference(e,er),"fresh query center");
 cout<<"controls=4 rejected; fresh centers and intervals checked\n";
}
int main(int argc,char**argv){try{
 if(argc==2&&string(argv[1])=="controls"){controls();return 0;}
 need(argc==9,"arm L shape geometry period epochs queries seed");
 string arm=argv[1],shape=argv[3],geom=argv[4];
 int L=stoi(argv[2]),period=stoi(argv[5]),epochs=stoi(argv[6]),nq=stoi(argv[7]),seed=stoi(argv[8]);
 need(L>=8&&L<=128&&!(L&(L-1))&&period>=1&&epochs>=1&&epochs<=2048&&nq>=1&&nq<=8,"worker caps");
 bool ref=arm=="reference",parent=arm=="parent",batch=arm=="batch",eager=arm=="eager",wait=arm.rfind("wait",0)==0;
 need(ref||parent||batch||eager||wait,"arm");
 int threshold=wait?stoi(arm.substr(4)):1;need(threshold>=1,"threshold");
 auto begin=clockx::now();unique_ptr<Persistent> cache;int version=-1,age=0,builds=0;Operator op{};
 for(int epoch=0;epoch<epochs;epoch++){
  int next=epoch/period;if(next!=version){version=next;auto updated=makeOperator(L,shape,seed,version);if(!equalOperator(op,updated))age=0;op=move(updated);}
  age++;
  auto b=makeBatch(op,geom,seed,epoch,nq);auto start=clockx::now();vector<Box> boxes;vector<Z> centers;int route=0;bool built=false;
  if(ref){auto r=reference(b);centers=centerReference(b,r);boxes=move(r.boxes);}
  else{
   if(cache&&!equalOperator(cache->op,op))cache.reset(); // charge invalidation
   bool eligible=(batch||wait)&&selectFusion(b,batchPolicy);
   if(eager||(wait&&eligible&&age>=threshold)){
    if(!cache){cache=make_unique<Persistent>(op);built=true;builds++;}
    auto a=cache->solve(op,b);boxes=move(a.boxes);centers=move(a.centers);route=2;
   }else if((batch||wait)&&eligible){
    rootcache.clear();auto a=runFusion(b,parentPolicy);rootcache.clear();need(!a.fallback,"batch fallback");boxes=move(a.boxes);centers=move(a.centers);route=1;
   }else{
    auto a=execute(b,-1,-1,parentPolicy);boxes=move(a.boxes);
   }
  }
  auto service=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-start).count();
  need(boxes.size()==size_t(nq),"output count");
  for(int j=0;j<nq;j++){
   auto&q=b.proto.q[j];auto&v=boxes[j];need(v.first<=v.second&&100*(v.second-v.first)<=S*q.D,"radius");
   cout<<"Q "<<epoch<<' '<<j<<' '<<v.first<<' '<<v.second<<' '<<S*q.D<<' ';
   if(centers.empty())cout<<"-";else cout<<centers[j];cout<<'\n';
  }cout.flush();
  auto cumulative=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-begin).count();
  cout<<"T "<<epoch<<' '<<service<<' '<<cumulative<<' '<<route<<' '<<built<<'\n';cout.flush();
 }
 cache.reset();cout<<"END "<<epochs<<' '<<builds<<'\n';
}catch(const exception&e){cerr<<e.what()<<'\n';return 1;}}

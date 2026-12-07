#include <algorithm>
#include <array>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <map>
#include <numeric>
#include <set>
#include <stdexcept>
#include <string>
#include <tuple>
#include <vector>
using namespace std;
using I=int64_t;using V=vector<int>;using Result=vector<V>;
using Clock=chrono::steady_clock;
void need(bool b,const char*s){if(!b)throw runtime_error(s);}
struct Point{int x,y,w;};
struct Dir{int M,a,b;};
struct Case{string id;int L,sign;vector<Point>p;vector<Dir>d;};
struct Work{I direct=0,leaf=0,part=0,merge=0,merge_add=0,agg=0,agg_scan=0,fold=0,plan=0,slots=0,pointslots=0,live=0,peak=0,nodes=0,depth=0,groups=0,reuse_bins=0,reuse_hits=0,sources=0;void alloc(I n){slots+=n;live+=n;peak=max(peak,live);}void release(I n){live-=n;need(live>=0,"allocation ledger");}};
static volatile uint64_t sink=0;
uint64_t hash_result(const Result&r){uint64_t h=14695981039346656037ull;for(auto&v:r){h=(h^uint64_t(v.size()))*1099511628211ull;for(int x:v)h=(h^uint32_t(x))*1099511628211ull;}return h;}
bool read_case(Case&c){int P,K;if(!(cin>>c.id>>c.L>>c.sign>>P>>K))return false;need(c.L>=2&&c.L<=512&&!(c.L&(c.L-1)),"grid cap");need(c.sign==1||c.sign==-1,"sign");c.p.clear();c.d.resize(K);set<int>seen;for(int i=0;i<P;i++){int j;cin>>j;need(j>=0&&j<c.L*c.L&&seen.insert(j).second,"cell");c.p.push_back({j%c.L,j/c.L,1});}for(auto&d:c.d){cin>>d.M>>d.a>>d.b;need(d.M>=2&&!(d.M&(d.M-1))&&c.L%d.M==0&&0<=d.a&&d.a<d.M&&0<=d.b&&d.b<d.M&&((d.a|d.b)&1),"direction");}need(bool(cin),"input");return true;}
int dim(int M){return max(1,M/4);}
void fold_bin(V&h,int M,int r,int value){if(M==2){h[0]+=(r?-value:value);return;}r=min(r,M-r);if(r==M/4)return;if(r>M/4)h[M/2-r]-=value;else h[r]+=value;}
V direct_real(const vector<Point>&p,Dir d,int sign,Work&w){V h(dim(d.M));w.slots+=h.size();for(auto z:p){int r=(d.a*z.x+d.b*z.y)&(d.M-1);fold_bin(h,d.M,r,sign*z.w);w.direct++;}return h;}
V direct_raw(const vector<Point>&p,Dir d){V h(d.M);for(auto z:p)h[(d.a*z.x+d.b*z.y)&(d.M-1)]+=z.w;return h;}
V raw_fold(const vector<Point>&p,Dir d,int sign,Work&w){V raw(d.M),h(dim(d.M));w.alloc(raw.size());w.slots+=h.size();for(auto z:p){raw[(d.a*z.x+d.b*z.y)&(d.M-1)]+=z.w;w.direct++;}for(int r=0;r<d.M;r++){fold_bin(h,d.M,r,sign*raw[r]);w.fold++;}w.release(raw.size());return h;}
vector<Point> aggregate(const Case&c,int M,Work&w){if(M==c.L){w.pointslots+=c.p.size();w.agg+=c.p.size();return c.p;}V g(M*M);w.slots+=g.size();for(auto p:c.p){g[(p.x&(M-1))+M*(p.y&(M-1))]+=p.w;w.agg++;}vector<Point>v;for(int j=0;j<M*M;j++){w.agg_scan++;if(g[j])v.push_back({j%M,j/M,g[j]});}w.pointslots+=v.size();return v;}
int inverse(int a,int M,Work&w){int u=1;for(int k=2;k<M;k*=2){u=(u*(2-a*u))&(M-1);w.plan++;}need((a*u&(M-1))==1,"inverse");return u;}
struct ChartDir{int i,t,u;};
// Exact parity recurrence, with child slopes reduced modulo N/2.
V project(const vector<Point>&p,int N,const V&t,int depth,Work&w){
 w.nodes++;V out(size_t(N)*t.size());w.alloc(out.size());
 if(!depth||N==1){for(size_t k=0;k<t.size();k++)for(auto z:p){out[k*N+((z.x+t[k]*z.y)&(N-1))]+=z.w;w.leaf++;}return out;}
 int H=N/2;V pos(H,-1),sub,mapidx(t.size());w.slots+=H+t.size();
 for(size_t j=0;j<t.size();j++){int v=t[j]&(H-1);if(pos[v]<0){pos[v]=sub.size();sub.push_back(v);}mapidx[j]=pos[v];w.plan++;}w.slots+=sub.size();
 array<vector<Point>,4>child;for(auto z:p){child[(z.x&1)+2*(z.y&1)].push_back({z.x/2,z.y/2,z.w});w.part++;w.pointslots++;}
 for(int c=0;c<4;c++)if(!child[c].empty()){
  auto h=project(child[c],H,sub,depth-1,w);int e=c&1,f=c/2;
  for(size_t j=0;j<t.size();j++){int off=e+t[j]*f;size_t src=size_t(mapidx[j])*H,dst=j*N;
   for(int r=0;r<H;r++){int v=h[src+r];w.merge++;if(v){out[dst+((2*r+off)&(N-1))]+=v;w.merge_add++;}}
  }w.release(h.size());
 }return out;
}
// Count a conservative unit-work proxy from slope-prefix counts and a cap on
// nonempty parity subgrids; fixed before any projection is evaluated.
int choose_depth(int M,const V&t,I P,Work&w){
 int maxd=0;for(int n=M;n>4;n/=2)maxd++;
 vector<I>k(maxd+1),a(maxd+1);I nodes=1;for(int j=0;j<=maxd;j++){
  int n=M>>j;V seen(n);w.slots+=n;for(int x:t){int i=x&(n-1);if(!seen[i]){seen[i]=1;k[j]++;}w.plan++;}a[j]=min(P,nodes);nodes*=4;
 }
 I best=INT64_MAX,acc=0;int bd=0;
 for(int j=0;j<=maxd;j++){
  int n=M>>j;I val=acc+k[j]*P+a[j]*k[j]*n;
  w.plan++;if(val<best){best=val;bd=j;}
  if(j<maxd)acc+=P+a[j]*k[j]*n+a[j+1]*k[j]*(n/2)+a[j]*k[j];
 }
 return bd;
}
V restore(const Case&c,int i,int u,const int*h,Work&w,bool validate){int M=c.d[i].M;V v(dim(M)),raw;I mass=0;if(validate)raw.resize(M);for(int r=0;r<M;r++){int z=h[r],k=(u*r)&(M-1);if(validate)raw[k]=z;fold_bin(v,M,k,c.sign*z);mass+=z;w.fold++;}need(mass==I(c.p.size()),"projection mass");if(validate)need(raw==direct_raw(c.p,c.d[i]),"raw projection mismatch");w.slots+=v.size();return v;}
struct Source{int M,chart,t;vector<ChartDir> targets;};
Result shared_levels(const Case&c,Work&w,bool validate){
 Result result(c.d.size());vector<int>order(c.d.size());iota(order.begin(),order.end(),0);stable_sort(order.begin(),order.end(),[&](int a,int b){w.plan++;return c.d[a].M>c.d[b].M;});
 map<tuple<int,int,int>,int>index;vector<Source>src;
 for(int i:order){auto d=c.d[i];int chart=(d.a&1)?0:1,u=chart?d.b:d.a,v=chart?d.a:d.b,t=(v*inverse(u,d.M,w))&(d.M-1);auto key=make_tuple(d.M,chart,t);w.plan++;
  auto it=index.find(key);int id;
  if(it!=index.end()){id=it->second;w.reuse_hits++;}
  else{id=src.size();src.push_back({d.M,chart,t,{}});for(int M=d.M;M>=2;M/=2){index.emplace(make_tuple(M,chart,t&(M-1)),id);w.plan++;}}
  src[id].targets.push_back({i,t,u});
 }
 w.sources=src.size();map<int,array<V,2>>groups;for(int i=0;i<int(src.size());i++){groups[src[i].M][src[i].chart].push_back(i);w.plan++;}
 for(auto&[M,charts]:groups){auto p=aggregate(c,M,w);w.groups++;
  for(int chart=0;chart<2;chart++)if(!charts[chart].empty()){
   V slopes;for(int i:charts[chart])slopes.push_back(src[i].t);w.slots+=slopes.size();
   int depth=choose_depth(M,slopes,p.size(),w);w.depth+=depth;
   if(chart)for(auto&z:p){swap(z.x,z.y);w.part++;}
   auto h=project(p,M,slopes,depth,w);
   if(chart)for(auto&z:p){swap(z.x,z.y);w.part++;}
   for(size_t j=0;j<slopes.size();j++){
    const auto&s=src[charts[chart][j]];map<int,vector<ChartDir>,greater<int>>targets;for(auto t:s.targets){targets[c.d[t.i].M].push_back(t);w.plan++;}
    int level=M;const int*raw=h.data()+j*M;V reduced;
    for(auto&[want,ds]:targets){
     while(level>want){int half=level/2;V next(half);w.alloc(next.size());for(int k=0;k<half;k++){next[k]=raw[k]+raw[k+half];w.reuse_bins+=2;}if(!reduced.empty())w.release(reduced.size());reduced=move(next);level=half;raw=reduced.data();}
     for(auto d:ds)result[d.i]=restore(c,d.i,d.u,raw,w,validate);
    }if(!reduced.empty())w.release(reduced.size());
   }w.release(h.size());
  }
 }need(w.live==0,"multiscale live slots");return result;
}
Result run(const Case&c,int arm,Work&w,bool validate_raw=false){
 if(arm==6)return shared_levels(c,w,validate_raw);
 Result result(c.d.size());
 if(arm<=1){for(size_t i=0;i<c.d.size();i++)result[i]=arm?raw_fold(c.p,c.d[i],c.sign,w):direct_real(c.p,c.d[i],c.sign,w);return result;}
 map<int,vector<int>>byM;for(size_t i=0;i<c.d.size();i++){byM[c.d[i].M].push_back(i);w.plan++;}
 for(auto&[M,ids]:byM){auto p=aggregate(c,M,w);w.groups++;
  if(arm<=3){for(int i:ids)result[i]=arm==3?raw_fold(p,c.d[i],c.sign,w):direct_real(p,c.d[i],c.sign,w);continue;}
  array<vector<ChartDir>,2>charts;for(int i:ids){auto d=c.d[i];int chart=(d.a&1)?0:1,u=chart?d.b:d.a,v=chart?d.a:d.b;int t=(v*inverse(u,M,w))&(M-1);charts[chart].push_back({i,t,u});w.plan++;}
  for(int chart=0;chart<2;chart++)if(!charts[chart].empty()){
   V slopes;map<int,int>idx;for(auto d:charts[chart]){if(!idx.count(d.t)){idx[d.t]=slopes.size();slopes.push_back(d.t);}w.plan++;}
   int depth=0;if(arm==4){for(int n=M;n>4;n/=2)depth++;}else depth=choose_depth(M,slopes,p.size(),w);
   w.depth+=depth;
   if(arm==5&&!depth&&!validate_raw){for(auto d:charts[chart])result[d.i]=raw_fold(p,c.d[d.i],c.sign,w);continue;}
   if(chart)for(auto&z:p){swap(z.x,z.y);w.part++;}
   auto h=project(p,M,slopes,depth,w);
   if(chart)for(auto&z:p){swap(z.x,z.y);w.part++;}
   for(auto d:charts[chart])result[d.i]=restore(c,d.i,d.u,h.data()+size_t(idx.at(d.t))*M,w,validate_raw);
   w.release(h.size());
  }
 }need(w.live==0,"live histogram slots");return result;
}
void printwork(const Work&w){cout<<' '<<w.direct<<' '<<w.leaf<<' '<<w.part<<' '<<w.merge<<' '<<w.merge_add<<' '<<w.agg<<' '<<w.agg_scan<<' '<<w.fold<<' '<<w.plan<<' '<<w.slots<<' '<<w.pointslots<<' '<<w.peak<<' '<<w.nodes<<' '<<w.depth<<' '<<w.groups<<' '<<w.reuse_bins<<' '<<w.reuse_hits<<' '<<w.sources;}
int main(int argc,char**argv){int reps=argc>1?stoi(argv[1]):3;need(reps>=1&&reps<=10,"repetitions");try{Case c;while(read_case(c)){
 array<Work,7>work;array<Result,7>check;for(int a=0;a<7;a++)check[a]=run(c,a,work[a],a>=4);for(int a=1;a<7;a++)need(check[a]==check[0],"real histogram mismatch");
 cout<<"C "<<c.id<<' '<<c.L<<' '<<c.p.size()<<' '<<c.d.size()<<' '<<hash_result(check[0])<<'\n';
 if(c.id.rfind("toy-",0)==0){for(size_t i=0;i<c.d.size();i++){cout<<"H "<<c.id<<' '<<i;for(int x:check[6][i])cout<<' '<<x;cout<<'\n';}}
 for(int r=0;r<reps;r++){array<I,7>ns{};array<Work,7>ww;for(int a=0;a<7;a++){int k=(r+a)%7;auto t=Clock::now();auto v=run(c,k,ww[k]);ns[k]=chrono::duration_cast<chrono::nanoseconds>(Clock::now()-t).count();need(v==check[0],"timed result mismatch");sink^=hash_result(v);}cout<<"T "<<c.id<<' '<<r;for(auto n:ns)cout<<' '<<n;for(auto&w:ww)printwork(w);cout<<'\n';}
 cout.flush();}}catch(const exception&e){cerr<<e.what()<<'\n';return 1;}return 0;}

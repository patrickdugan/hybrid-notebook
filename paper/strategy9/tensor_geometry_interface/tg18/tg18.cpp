// TG-18: bounded mixed-width native exact observable dictionaries.
// Reuse the exact TG-17 convolution, basis, result and schoolbook kernels.
#pragma GCC diagnostic push
#pragma GCC diagnostic ignored "-Wreturn-type"
#define main tg17_unused_main
#include "../tg17/tg17.cpp"
#undef main
#pragma GCC diagnostic pop
namespace tg18 {
constexpr int RMAX=8;
const char* names[]={"forward","guard","two64","four32","eight16","eight32","mix32","mix16","mix16_cramer"};
const char* families[]={"stable2","plane4","plane6","plane8","return6","sparse8","full","range32","range64","gap16","gap32"};
constexpr int A=9,F=11;
const int weights[NQ][2]={{2,0},{0,3},{1,1},{1,-1},{2,1},{1,2},{-2,1},{3,-2},{-3,1},{1,-3},{2,3},{3,1},{-1,3},{3,2},{-2,3},{3,-1}};
std::vector<Event> fixtures(int d,int seed,int sh){
 U s=U(seed)+1000*d+sh;std::vector<Event> ev(NB);std::vector<int> J(d);std::iota(J.begin(),J.end(),0);
 for(int j=16;j<d;++j)std::swap(J[j],J[j+step(s)%(d-j)]);
 auto gen=[&](bool sparse,int bound){std::vector<I> v(d);for(int j=0;j<(sparse?std::max(8,d/16):d);++j){I x=1+step(s)%bound;v[J[j]]=step(s)%2?x:-x;}return v;};
 std::vector<I> f;
 for(int t=0;t<NB;++t){bool sp=sh==5;if(!t||(sh!=0&&sh!=6)){f=gen(sp,5);for(I&x:f)x*=2;if(sh>=7){std::fill(f.begin(),f.end(),0);f[0]=I(1)<<(sh==7?15:sh==8?31:sh==9?14:30);}}
  auto&e=ev[t];e.f=f;e.nz=nonzero(f);W eta=mass(f);std::array<std::vector<I>,NQ> hs;
  if(sh==6){for(int i=0;i<NQ;++i){hs[i]=gen(false,5);for(int j=0;j<NQ;++j)hs[i][j]=i==j;}}
  else if(sh>=9){int k=sh==9?7:3;std::vector<std::vector<I>> v(k+2);for(int i=0;i<k+2;++i){v[i]=gen(false,1);for(int j=0;j<k+2;++j)v[i][j]=i==j;}
   for(int i=0;i<k;++i){hs[i]=v[i];}hs[k]=v[k+1];for(auto&x:hs[k])x*=3;hs[k+1]=v[k];
   for(int i=k+2;i<NQ;++i){int a=(i-k-2)%(k+1),b=(a+1)%(k+1);hs[i]=v[a];for(int j=0;j<d;++j)hs[i][j]+=((i%2)?1:-1)*v[b][j];}}
  else {int planes=sh==0?1:sh==1?2:sh==2||sh==4?3:4;std::vector<std::vector<I>> v(2*planes);for(int i=0;i<2*planes;++i){v[i]=gen(sp,5);for(int j=0;j<2*planes;++j)v[i][j]=i==j;}
   auto mix=[&](int p,int q){auto x=v[2*p];for(int j=0;j<d;++j)x[j]=weights[q][0]*x[j]+weights[q][1]*v[2*p+1][j];return x;};
   int used[4]{};for(int i=0;i<NQ;++i){int p=sh==4?(i<4?0:i<8?1:i<12?2:0):i%planes;hs[i]=mix(p,used[p]++);}
   if(t%2&&(sh==1||sh==2||sh==3||sh==4))for(int j=NQ-1;j>0;--j)std::swap(hs[j],hs[step(s)%(j+1)]);
  }
  for(int i=0;i<NQ;++i){for(I x:hs[i])assert(x>=-25&&x<=25);e.q[i]=query(hs[i],eta);}
 }return ev;
}
struct Count18{U conv=0,prop=0,propHits=0,span=0,pivot=0,cert=0,rad=0,detCalls=0,adjBuilds=0,weightTerms=0,range=0,store=0,load=0,rejectWidth=0,rejectBudget=0,fullDirect=0,pub16=0,pub32=0,pub64=0,peakRank=0,peakPayload=0,maxAbs=0,afterReject=0;};
using Matrix=std::array<std::array<I,RMAX>,RMAX>;
using WideMatrix=std::array<std::array<H,RMAX>,RMAX>;
struct Rank18{std::array<int,RMAX> ids{},cols{};int n=0;I D=1;Matrix adj{};};
struct Rep18{int off=0,width=0;Pair p;};
struct Meta18{Rank18 rank;std::array<Rep18,RMAX> rep{};std::array<int,NQ> seen{};std::array<Pair,NQ> values{};int ns=0,units=0;bool budgetRejected=false;Matrix mat{},sub{};WideMatrix tmp{};std::array<I,RMAX>w{};};
I narrowI(H x){assert(x>=std::numeric_limits<I>::min()&&x<=std::numeric_limits<I>::max());return I(x);}
I detBareiss(const Matrix&M,int n,WideMatrix&T,Count18&c){++c.detCalls;if(n==0)return 1;for(int i=0;i<n;++i)for(int j=0;j<n;++j)T[i][j]=M[i][j];H prev=1;int sign=1;
 for(int k=0;k<n-1;++k){int p=k;while(p<n&&!T[p][k])++p;if(p==n)return 0;if(p!=k){std::swap(T[p],T[k]);sign=-sign;}H v=T[k][k];for(int i=k+1;i<n;++i){for(int j=k+1;j<n;++j){H z=T[i][j]*v-T[i][k]*T[k][j];assert(z%prev==0);T[i][j]=z/prev;}T[i][k]=0;}prev=v;}
 return narrowI(sign*T[n-1][n-1]);
}
void minorMatrix(const Event&e,const Rank18&r,Matrix&m,int replace=-1,int id=-1){for(int i=0;i<r.n;++i)for(int j=0;j<r.n;++j)m[i][j]=e.q[j==replace?id:r.ids[j]].h[r.cols[i]];}
void prepareAdj(const Event&e,Rank18&r,Meta18&m,Count18&c){minorMatrix(e,r,m.mat);for(int i=0;i<r.n;++i)for(int j=0;j<r.n;++j){int a=0;for(int x=0;x<r.n;++x)if(x!=i){int b=0;for(int y=0;y<r.n;++y)if(y!=j)m.sub[a][b++]=m.mat[x][y];++a;}I v=detBareiss(m.sub,r.n-1,m.tmp,c);r.adj[j][i]=(i+j)%2?-v:v;}++c.adjBuilds;
 // exact identity for cached inverse, using a wide numerator.
 for(int i=0;i<r.n;++i)for(int j=0;j<r.n;++j){H z=0;for(int k=0;k<r.n;++k)z+=H(r.adj[i][k])*m.mat[k][j];assert(z==(i==j?r.D:0));}}
Rank18 extend(const Event&e,const Rank18&r,int id,Meta18&m,Count18&c,bool cached){Rank18 a=r;assert(r.n<RMAX);a.ids[a.n++]=id;if(a.n==1){a.cols[0]=e.q[id].nz[0];a.D=e.q[id].h[a.cols[0]];if(cached)prepareAdj(e,a,m,c);return a;}for(int j=0;j<(int)e.f.size();++j){if(std::find(r.cols.begin(),r.cols.begin()+r.n,j)!=r.cols.begin()+r.n)continue;++c.pivot;a.cols[a.n-1]=j;minorMatrix(e,a,m.mat);a.D=detBareiss(m.mat,a.n,m.tmp,c);if(a.D){if(cached)prepareAdj(e,a,m,c);return a;}}a.n=0;return a;}
bool related(const Event&e,const Rank18&r,int id,Meta18&m,Count18&c,bool cached){assert(r.n>0&&r.D);I s=r.D<0?-1:1,D=s*r.D;const auto&h=e.q[id].h;for(int j=0;j<r.n;++j){if(cached){H z=0;for(int k=0;k<r.n;++k){z+=H(r.adj[j][k])*h[r.cols[k]];++c.weightTerms;}m.w[j]=narrowI(s*z);}else{minorMatrix(e,r,m.mat,j,id);m.w[j]=s*detBareiss(m.mat,r.n,m.tmp,c);}}
 for(int i=0;i<(int)e.f.size();++i){H z=0;for(int j=0;j<r.n;++j)z+=H(m.w[j])*e.q[r.ids[j]].h[i];++c.cert;if(z!=H(D)*h[i])return false;}return true;}
bool proportional(const Query&a,const Query&b,Count18&c){if(a.nz.size()!=b.nz.size())return false;I x=a.h[a.nz[0]],y=b.h[b.nz[0]];for(size_t j=0;j<a.nz.size();++j){++c.prop;int i=a.nz[j],k=b.nz[j];if(i!=k||a.h[i]*y!=b.h[k]*x)return false;}return true;}
bool fit16(I x){return x>=INT16_MIN&&x<=INT16_MAX;}bool fit32(I x){return x>=INT32_MIN&&x<=INT32_MAX;}
U absU(I x){return x<0?U(-(x+1))+1:U(x);}
struct State18{int d,arm,cap,unitsBudget;Meta18 m{};Count18 c{};std::unique_ptr<I[]> work;std::unique_ptr<unsigned char[]> payload;const Basis*bp;
 State18(int n,int a,const Basis&b):d(n),arm(a),cap(a<2?0:a==2?2:a==3?4:8),unitsBudget(a<2?0:a==5?16:8),work(new I[6*n]),payload(unitsBudget?new unsigned char[unitsBudget*2*n]:nullptr),bp(&b){}
 U reserved()const{return sizeof(State18)+U(6*d*sizeof(I))+U(unitsBudget*2*d);}
 void reset(){m=Meta18{};}
 bool cached()const{return arm!=8;}
 Pair direct(const Event&e,int id){++c.conv;convolve(e,e.q[id],work.get(),d);return dot(work.get(),*bp,d);}
 int choose(){bool n16=true,n32=true;for(int j=0;j<d;++j){I x=work[j];++c.range;n16&=fit16(x);n32&=fit32(x);c.maxAbs=std::max(c.maxAbs,absU(x));}if(arm==2)return 8;if(arm==3||arm==5)return n32?4:0;if(arm==4)return n16?2:0;if(arm==6)return n32?4:8;return n16?2:n32?4:8;}
 void store(Rep18&r,int w){assert(w==2||w==4||w==8);assert(r.off>=0&&r.off+w*d<=unitsBudget*2*d);unsigned char*p=payload.get()+r.off;for(int j=0;j<d;++j){I x=work[j];if(w==2){assert(fit16(x));int16_t z=int16_t(x);std::memcpy(p+2*j,&z,2);}else if(w==4){assert(fit32(x));int32_t z=int32_t(x);std::memcpy(p+4*j,&z,4);}else std::memcpy(p+8*j,&x,8);++c.store;}r.width=w;if(w==2)++c.pub16;else if(w==4)++c.pub32;else ++c.pub64;}
 I get(const Rep18&r,int j){assert(j>=0&&j<d&&r.off+r.width*d<=unitsBudget*2*d);++c.load;const unsigned char*p=payload.get()+r.off+r.width*j;if(r.width==2){int16_t x;std::memcpy(&x,p,2);return x;}if(r.width==4){int32_t x;std::memcpy(&x,p,4);return x;}assert(r.width==8);I x;std::memcpy(&x,p,8);return x;}
 Pair acquire(const Event&e,int id){Pair p=direct(e,id);int w=choose();if(!w){++c.rejectWidth;return p;}if(m.units+w/2>unitsBudget){++c.rejectBudget;m.budgetRejected=true;return p;}Rank18 R=extend(e,m.rank,id,m,c,cached());assert(R.n==m.rank.n+1);auto&r=m.rep[m.rank.n];r={m.units*2*d,w,p};store(r,w);m.units+=w/2;m.rank=R;c.peakRank=std::max(c.peakRank,U(R.n));c.peakPayload=std::max(c.peakPayload,U(m.units*2*d));if(m.budgetRejected)++c.afterReject;return p;}
 Pair combine(){const auto&R=m.rank;I D=R.D<0?-R.D:R.D;Pair p;for(int i=0;i<R.n;++i)p.m+=W(m.w[i])*m.rep[i].p.m;assert(p.m%D==0);p.m/=D;for(int j=0;j<d;++j){H z=0;for(int i=0;i<R.n;++i)z+=H(m.w[i])*get(m.rep[i],j);assert(z%D==0);I v=narrowI(z/D);++c.rad;p.r+=W(absU(v))*bp->r[j];}return p;}
 Pair serve(const Event&e,int id){const auto&q=e.q[id];if(q.nz.empty())return {};if(arm==0)return direct(e,id);for(int i=0;i<m.ns;++i){int j=m.seen[i];if(proportional(e.q[j],q,c)){++c.propHits;return scale(m.values[j],e.q[j],q);}}Pair p;if(arm==1)p=direct(e,id);else if(m.rank.n&&related(e,m.rank,id,m,c,cached())){++c.span;p=combine();}else if(m.rank.n<cap&&m.units<unitsBudget)p=acquire(e,id);else{++c.fullDirect;p=direct(e,id);}m.seen[m.ns++]=id;m.values[id]=p;return p;}
};
struct Run18{Count18 c;U ns,cpu,reserved;std::array<Result,NC>out;};
Run18 run(int d,int arm,const std::vector<Event>&ev,const Basis&b){auto start=std::chrono::steady_clock::now();U cpu=cpuns();State18 s(d,arm,b);Run18 r{};for(int t=0;t<NB;++t){s.reset();for(int i=0;i<NQ;++i){auto p=s.serve(ev[t],i);auto D=ev[t].q[i].D;assert(p.r>=0&&200*p.r<=D);r.out[t*NQ+i]={p,D};}}r.c=s.c;r.reserved=s.reserved();r.cpu=cpuns()-cpu;r.ns=std::chrono::duration_cast<std::chrono::nanoseconds>(std::chrono::steady_clock::now()-start).count();return r;}
void codecAudit(const Basis&b){for(I v:{I(INT16_MIN)-1,I(INT16_MIN),I(-1),I(0),I(1),I(INT16_MAX),I(INT16_MAX)+1,I(INT32_MIN)-1,I(INT32_MIN),I(INT32_MAX),I(INT32_MAX)+1,INT64_MIN,INT64_MAX}){for(int arm=2;arm<A;++arm){State18 s(16,arm,b);std::fill_n(s.work.get(),16,v);int w=s.choose(),want=arm==2?8:arm==3||arm==5?(fit32(v)?4:0):arm==4?(fit16(v)?2:0):arm==6?(fit32(v)?4:8):fit16(v)?2:fit32(v)?4:8;assert(w==want);if(w){Rep18 r;s.store(r,w);for(int i=0;i<16;++i)assert(s.get(r,i)==v);}}}}
void print(const Count18&c){for(U v:{c.conv,c.prop,c.propHits,c.span,c.pivot,c.cert,c.rad,c.detCalls,c.adjBuilds,c.weightTerms,c.range,c.store,c.load,c.rejectWidth,c.rejectBudget,c.fullDirect,c.pub16,c.pub32,c.pub64,c.peakRank,c.peakPayload,c.maxAbs,c.afterReject})std::cout<<','<<v;}
}
int main(int argc,char**argv){using namespace tg18;assert(argc>=3);int reps=std::stoi(argv[1]);assert(reps>0);bool audit=std::string(argv[2])=="audit";std::string path=argc>3?argv[3]:"../tg17/basis.tsv";auto b16=load(16,path);tg18::codecAudit(b16);cpu_set_t s;CPU_ZERO(&s);assert(sched_getaffinity(0,sizeof(s),&s)==0);int cpu=0;while(cpu<CPU_SETSIZE&&!CPU_ISSET(cpu,&s))++cpu;assert(cpu<CPU_SETSIZE);CPU_ZERO(&s);CPU_SET(cpu,&s);assert(sched_setaffinity(0,sizeof(s),&s)==0);std::cerr<<"cpu="<<cpu<<" sizeof_state="<<sizeof(State18)<<" sizeof_meta="<<sizeof(Meta18)<<" sizeof_run="<<sizeof(Run18)<<"\n";
 std::cout<<"d,seed,shape,arm,rep,ns,cpu_ns,reserved,digest,conv,propVisits,propHits,span,pivotVisits,certVisits,radVisits,detCalls,adjBuilds,weightTerms,rangeVisits,storeVisits,loadVisits,rejectWidth,rejectBudget,fullDirect,pub16,pub32,pub64,peakRank,peakPayload,maxAbs,afterReject\n";
 for(int d:{128,512}){auto b=load(d,path);for(int seed:{180801,180802})for(int sh=0;sh<F;++sh){auto ev=fixtures(d,seed,sh);auto ref=reference(d,ev,b,audit);U h=digest(ref);for(int rep=0;rep<reps;++rep){std::array<int,A>order;std::iota(order.begin(),order.end(),0);std::mt19937 g(seed+d+1000*sh+rep);std::shuffle(order.begin(),order.end(),g);for(int a:order){auto r=tg18::run(d,a,ev,b);assert(r.out==ref);assert(digest(r.out)==h);assert(r.c.peakRank<=U(a<2?0:a==2?2:a==3?4:8));assert(r.c.peakPayload<=r.reserved-sizeof(State18)-6*d*sizeof(I));std::cout<<d<<','<<seed<<','<<families[sh]<<','<<names[a]<<','<<rep<<','<<r.ns<<','<<r.cpu<<','<<r.reserved<<','<<h;tg18::print(r.c);std::cout<<'\n';}}}}
}

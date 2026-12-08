// TG-20: held-out exact witness screening and inductive border certification.
#include "tg19_core.hpp"
namespace tg20 {
using namespace tg19;
constexpr int NA=10,NF=16;
const char* arms20[]={"forward","guard","four32","mix32","update16","cost16","credit16","screen16","border16","screenborder16"};
const char* shapes20[]={"stable2","plane4","plane6","plane8","return6","sparse8","full","range32","range64","gap16","gap32","late8","costshift","tailmiss","denseminor","shortstop"};
struct More{U screenTests=0,screenReject=0,witnessSet=0,blockChecks=0,blockTerms=0;};
// Verify the new adjugate by induction from the already certified old minor.
// Recompute both Schur factors from old A and the new border, and check
// each block against the exact identity. Every product uses int128.
void borderCheck(const Event&e,const Rank18&r,const Rank18&a,More&y){
 int n=r.n; if(!n){assert(a.n==1&&a.adj[0][0]==1&&a.D==e.q[a.ids[0]].h[a.cols[0]]);y.blockChecks+=3;return;}
 assert(a.n==n+1&&a.D&&r.D); std::array<H,RMAX> u{},v{},L{},R{};
 for(int i=0;i<n;++i){assert(a.ids[i]==r.ids[i]&&a.cols[i]==r.cols[i]);u[i]=e.q[a.ids[n]].h[r.cols[i]];v[i]=e.q[r.ids[i]].h[a.cols[n]];}
 for(int i=0;i<n;++i)for(int j=0;j<n;++j){L[i]+=H(r.adj[i][j])*u[j];R[i]+=v[j]*r.adj[j][i];y.blockTerms+=2;}
 H E=H(r.D)*e.q[a.ids[n]].h[a.cols[n]];for(int i=0;i<n;++i){E-=v[i]*L[i];++y.blockTerms;}
 assert(E==a.D&&a.adj[n][n]==r.D);y.blockChecks+=2;
 for(int i=0;i<n;++i){assert(a.adj[i][n]==-L[i]&&a.adj[n][i]==-R[i]);y.blockChecks+=2;
  for(int j=0;j<n;++j){assert(H(r.D)*a.adj[i][j]==E*r.adj[i][j]+L[i]*R[j]);++y.blockChecks;y.blockTerms+=3;}}
}
Rank18 fastExtend(const Event&e,const Rank18&r,int id,Meta18&m,Count18&c,Extra&x,More&y){
 (void)m; Rank18 a=r;assert(r.n<RMAX&&!e.q[id].nz.empty());a.ids[a.n++]=id;int n=r.n;
 if(!n){a.cols[0]=e.q[id].nz[0];a.D=e.q[id].h[a.cols[0]];a.adj[0][0]=1;++x.updateBuilds;borderCheck(e,r,a,y);return a;}
 std::array<H,RMAX> L{},R{};
 for(int i=0;i<n;++i)for(int j=0;j<n;++j){L[i]+=H(r.adj[i][j])*e.q[id].h[r.cols[j]];++x.updateTerms;}
 for(int col=0;col<(int)e.f.size();++col){if(std::find(r.cols.begin(),r.cols.begin()+n,col)!=r.cols.begin()+n)continue;++c.pivot;
  H E=H(r.D)*e.q[id].h[col];for(int j=0;j<n;++j){E-=H(e.q[r.ids[j]].h[col])*L[j];++x.updateTerms;}if(!E)continue;
  a.cols[n]=col;a.D=narrowI(E);
  for(int j=0;j<n;++j)for(int k=0;k<n;++k){R[j]+=H(e.q[r.ids[k]].h[col])*r.adj[k][j];++x.updateTerms;}
  for(int i=0;i<n;++i){for(int j=0;j<n;++j){H z=E*r.adj[i][j]+L[i]*R[j];assert(z%r.D==0);a.adj[i][j]=narrowI(z/r.D);++x.updateDivisions;++x.updateTerms;}a.adj[i][n]=narrowI(-L[i]);a.adj[n][i]=narrowI(-R[i]);}a.adj[n][n]=r.D;
  borderCheck(e,r,a,y);++x.updateBuilds;return a;
 }a.n=0;return a;
}
struct State20:State19{
 int variant,witness=-1; More y{};
 State20(int n,int a,const Basis&b):State19(n,a==0?0:a==1?1:a==2?2:a==3?3:a==4?5:a==6?7:6,b),variant(a){}
 U reserved20()const{return reserved19()-sizeof(State19)+sizeof(State20);}
 void reset20(){reset19();witness=-1;}
 bool screened(const Event&e,int id){auto&r=m.rank;const auto&h=e.q[id].h;I s=r.D<0?-1:1,D=s*r.D;
  for(int j=0;j<r.n;++j){H z=0;for(int k=0;k<r.n;++k){z+=H(r.adj[j][k])*h[r.cols[k]];++c.weightTerms;}m.w[j]=narrowI(s*z);}
  auto check=[&](int i){H z=0;for(int j=0;j<r.n;++j)z+=H(m.w[j])*e.q[r.ids[j]].h[i];++c.cert;return z==H(D)*h[i];};
  int first=witness;if(first>=0){++y.screenTests;if(!check(first)){++y.screenReject;return false;}}
  for(int i=0;i<d;++i)if(i!=first&&!check(i)){witness=i;++y.witnessSet;return false;}
  return true;
 }
 Pair admit20(const Event&e,int id){Pair p=direct(e,id);int w=choose();if(!w){++c.rejectWidth;return p;}if(m.units+w/2>unitsBudget){++c.rejectBudget;m.budgetRejected=true;return p;}
  Rank18 R=variant>=8?fastExtend(e,m.rank,id,m,c,x,y):blockExtend(e,m.rank,id,m,c,x);assert(R.n==m.rank.n+1);auto&r=m.rep[m.rank.n];r={m.units*2*d,w,p};store(r,w);m.units+=w/2;m.rank=R;witness=-1;c.peakRank=std::max(c.peakRank,U(R.n));c.peakPayload=std::max(c.peakPayload,U(m.units*2*d));if(m.budgetRejected)++c.afterReject;return p;}
 Pair serve20(const Event&e,int id){if(variant<7)return serve19(e,id);const auto&q=e.q[id];if(q.nz.empty())return {};for(int i=0;i<m.ns;++i){int j=m.seen[i];if(proportional(e.q[j],q,c)){++c.propHits;return scale(m.values[j],e.q[j],q);}}
  Pair p;I F=forwardQuote(e,id);int r=m.rank.n;bool test=r>0,admit=r<cap&&m.units<unitsBudget;
  if(F<8*I(d)||(test&&F<relationQuote(r))){++x.skipCheap;test=admit=false;}
  if(test){++x.probeTests;bool hit=variant==8?related(e,m.rank,id,m,c,true):screened(e,id);if(hit){++c.span;p=combine();m.seen[m.ns++]=id;m.values[id]=p;return p;}}
  if(admit&&(!r||test)){I Q=admissionQuote(r);x.admitQuote+=U(Q);if(Q<=F)p=admit20(e,id);else{++x.skipAdmission;p=direct(e,id);}}
  else{++c.fullDirect;p=direct(e,id);}m.seen[m.ns++]=id;m.values[id]=p;return p;
 }
};
std::vector<Event> fixtures20(int d,int seed,int sh){if(sh<13)return fixture19(d,seed,sh);auto ev=fixtures(d,seed,3);U s=U(seed)+20000*sh+d;
 for(auto&e:ev){W eta=mass(e.f);std::array<std::vector<I>,8> rows;for(int i=0;i<8;++i){rows[i].resize(d);for(auto&z:rows[i])z=I(step(s)%7)-3;for(int j=0;j<8;++j)rows[i][j]=i==j?(i%2?-2:2):0;}
  if(sh==13){ // Eight independent rows, late-coordinate misses, then useful late span hits.
   for(int i=0;i<8;++i)e.q[i]=query(rows[i],eta);
   for(int i=8;i<14;++i){auto h=rows[i-8];for(int j=0;j<d;++j)h[j]+=rows[(i-7)%8][j];if(i<12)h[d-1]+=i-7;e.q[i]=query(h,eta);}
   for(int i=14;i<16;++i){auto h=rows[i-14];for(int j=0;j<d;++j)h[j]-=rows[i-12][j];e.q[i]=query(h,eta);}
  }else if(sh==14){ // Dense non-anchor minor; independent audit handles singular attempts too.
   auto old=rows;for(int i=0;i<8;++i){for(int j=0;j<d;++j)rows[i][j]=old[i][j]+(i?old[i-1][j]:0)+(i>1?old[i-2][j]:0);}
   for(int i=0;i<8;++i)e.q[i]=query(rows[i],eta);
   for(int i=8;i<16;++i){auto h=rows[i-8];for(int j=0;j<d;++j)h[j]-=rows[(i-7)%8][j];e.q[i]=query(h,eta);}
  }else{ // Short effective horizon: only four or eight nonzero queries, rest exact zeros.
   int n=step(s)%2?4:8;for(int i=n;i<NQ;++i)e.q[i]=query(std::vector<I>(d),eta);
  }
 }return ev;}
struct Run20{Count18 c;Extra x;More y;U ns,cpu,reserved;std::array<Result,NC>out;};
Run20 run20(int d,int a,const std::vector<Event>&ev,const Basis&b){auto start=std::chrono::steady_clock::now();U cpu=cpuns();State20 s(d,a,b);Run20 r{};for(int t=0;t<NB;++t){s.reset20();for(int i=0;i<NQ;++i){Pair p=s.serve20(ev[t],i);auto D=ev[t].q[i].D;assert(p.r>=0&&200*p.r<=D);r.out[t*NQ+i]={p,D};}}r.c=s.c;r.x=s.x;r.y=s.y;r.reserved=s.reserved20();r.cpu=cpuns()-cpu;r.ns=std::chrono::duration_cast<std::chrono::nanoseconds>(std::chrono::steady_clock::now()-start).count();return r;}
// Independent compare with the full cofactor and cubic identity path.
void audit20(){U seed=201099,checks=0,dep=0,nonanchor=0;Count18 c{};Extra x{};More y{};for(int t=0;t<256;++t){Event e;e.f.resize(16);Meta18 m{},v{};Rank18 r{},q{};for(int i=0;i<8;++i){std::vector<I> h(16);for(I&z:h)z=I(step(seed)%21)-10;if(i==3&&t%4==0)h=e.q[1].h;else if(t%2==0){ // Dense nearly dependent rows: common row plus signed unit perturbations.
 for(int j=0;j<16;++j)h[j]=(j%2?7:-7);
 h[i]+=i%2?1:-1;
 }e.q[i]=query(h,1);if(e.q[i].nz.empty())continue;auto a=fastExtend(e,r,i,m,c,x,y),b=extend(e,q,i,v,c,true);assert(a.n==b.n);if(!a.n){++dep;continue;}assert(a.D==b.D&&a.cols==b.cols&&a.ids==b.ids);for(int j=0;j<a.n;++j)for(int k=0;k<a.n;++k){assert(a.adj[j][k]==b.adj[j][k]);++checks;}if(t%2==0)++nonanchor;r=a;q=b;}}std::cerr<<"independent_adjugate_entries="<<checks<<" dependent="<<dep<<" near_dependent_family_extensions="<<nonanchor<<" block_checks="<<y.blockChecks<<"\n";}
}
int main(int argc,char**argv){using namespace tg20;assert(argc>=3);int reps=std::stoi(argv[1]);assert(reps>0);bool audit=std::string(argv[2])=="audit";std::string path=argc>3?argv[3]:"../tg17/basis.tsv";auto b16=load(16,path);tg18::codecAudit(b16);audit20();cpu_set_t s;CPU_ZERO(&s);assert(sched_getaffinity(0,sizeof(s),&s)==0);int cpu=0;while(cpu<CPU_SETSIZE&&!CPU_ISSET(cpu,&s))++cpu;assert(cpu<CPU_SETSIZE);CPU_ZERO(&s);CPU_SET(cpu,&s);assert(sched_setaffinity(0,sizeof(s),&s)==0);std::cerr<<"cpu="<<cpu<<" sizeof_state="<<sizeof(State20)<<" sizeof_run="<<sizeof(Run20)<<"\n";
 std::cout<<"d,seed,shape,arm,rep,ns,cpu_ns,reserved,digest,conv,propVisits,propHits,span,pivotVisits,certVisits,radVisits,detCalls,adjBuilds,weightTerms,rangeVisits,storeVisits,loadVisits,rejectWidth,rejectBudget,fullDirect,pub16,pub32,pub64,peakRank,peakPayload,maxAbs,afterReject,updateBuilds,updateTerms,updateDivisions,identityChecks,skipCheap,skipProbe,skipAdmission,probeTests,creditUses,admitQuote,screenTests,screenReject,witnessSet,blockChecks,blockTerms\n";
 for(int d:{128,512}){auto b=load(d,path);for(int seed:{200801,200802,200901,200902})for(int sh=0;sh<NF;++sh){auto ev=fixtures20(d,seed,sh);for(const auto&e:ev)for(const auto&q:e.q)for(I h:q.h)assert(h>=-50&&h<=50);auto ref=reference(d,ev,b,audit);U h=digest(ref);for(int rep=0;rep<reps;++rep){std::array<int,tg20::NA>order;std::iota(order.begin(),order.end(),0);std::mt19937 g(seed+d+1000*sh+rep);std::shuffle(order.begin(),order.end(),g);for(int a:order){auto r=run20(d,a,ev,b);assert(r.out==ref);assert(digest(r.out)==h);assert(r.c.peakPayload<=r.reserved-sizeof(State20)-6*d*sizeof(I));std::cout<<d<<','<<seed<<','<<shapes20[sh]<<','<<arms20[a]<<','<<rep<<','<<r.ns<<','<<r.cpu<<','<<r.reserved<<','<<h;tg18::print(r.c);printExtra(r.x);for(U v:{r.y.screenTests,r.y.screenReject,r.y.witnessSet,r.y.blockChecks,r.y.blockTerms})std::cout<<','<<v;std::cout<<'\n';}}}}
}

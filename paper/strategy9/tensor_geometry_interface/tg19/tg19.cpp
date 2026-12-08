// TG-19: exact block adjugate extension and cost-aware mixed-width dictionary.
#include "tg18_core.hpp"
namespace tg19 {
using namespace tg18;
constexpr int NA19=8,NF19=13;
const char* armnames[]={"forward","guard","four32","mix32","mix16","update16","cost16","credit16"};
const char* shapeNames[]={"stable2","plane4","plane6","plane8","return6","sparse8","full","range32","range64","gap16","gap32","late8","costshift"};
struct Extra{U updateBuilds=0,updateTerms=0,updateDivisions=0,identityChecks=0,skipCheap=0,skipProbe=0,skipAdmission=0,probeTests=0,creditUses=0,admitQuote=0;};
// M'=[M u; v^T a]. E=D*a-v^T*adj(M)*u.
// adj(M')=[(E*adj(M)+(adj(M)u)(v^T adj(M)))/D, -adj(M)u; -v^T adj(M), D].
Rank18 blockExtend(const Event&e,const Rank18&r,int id,Meta18&m,Count18&c,Extra&x){
 Rank18 a=r;assert(r.n<RMAX);a.ids[a.n++]=id;int n=r.n;
 if(!n){a.cols[0]=e.q[id].nz[0];a.D=e.q[id].h[a.cols[0]];a.adj[0][0]=1;++x.updateBuilds;++x.identityChecks;return a;}
 std::array<H,RMAX> u{},left{},right{};
 for(int j=0;j<n;++j)u[j]=e.q[id].h[r.cols[j]];
 for(int i=0;i<n;++i)for(int j=0;j<n;++j){left[i]+=H(r.adj[i][j])*u[j];++x.updateTerms;}
 for(int col=0;col<(int)e.f.size();++col){if(std::find(r.cols.begin(),r.cols.begin()+n,col)!=r.cols.begin()+n)continue;++c.pivot;
  H E=H(r.D)*e.q[id].h[col];for(int j=0;j<n;++j){E-=H(e.q[r.ids[j]].h[col])*left[j];++x.updateTerms;}
  if(!E)continue;
  a.cols[n]=col;a.D=narrowI(E);
  for(int j=0;j<n;++j)for(int k=0;k<n;++k){right[j]+=H(e.q[r.ids[k]].h[col])*r.adj[k][j];++x.updateTerms;}
  for(int i=0;i<n;++i){for(int j=0;j<n;++j){H z=E*r.adj[i][j]+left[i]*right[j];assert(z%r.D==0);a.adj[i][j]=narrowI(z/r.D);++x.updateDivisions;++x.updateTerms;}a.adj[i][n]=narrowI(-left[i]);a.adj[n][i]=narrowI(-right[i]);}a.adj[n][n]=r.D;
  minorMatrix(e,a,m.mat);for(int i=0;i<a.n;++i)for(int j=0;j<a.n;++j){H z=0;for(int k=0;k<a.n;++k)z+=H(a.adj[i][k])*m.mat[k][j];assert(z==(i==j?a.D:0));++x.identityChecks;}
  ++x.updateBuilds;return a;
 }a.n=0;return a;
}
struct State19:State18{
 int mode;Extra x{};int hits=0,misses=0,cool=0;
 State19(int d,int a,const Basis&b):State18(d,a<2?a:a==2?3:a==3?6:7,b),mode(a){}
 U reserved19()const{return State18::reserved()-sizeof(State18)+sizeof(State19);}
 void reset19(){reset();hits=misses=cool=0;}
 I forwardQuote(const Event&e,int id)const{return std::min(3*I(e.nz.size())*I(e.q[id].nz.size())+d,kscore(d)+3*d);}
 I relationQuote(int r)const{return (4*I(r)+8)*d+4*I(r)*r;}
 I admissionQuote(int r)const{return (4*I(r)+8)*d+8*I(r+1)*(r+1)*(r+1);}
 Pair acquire19(const Event&e,int id){Pair p=direct(e,id);int w=choose();if(!w){++c.rejectWidth;return p;}if(m.units+w/2>unitsBudget){++c.rejectBudget;m.budgetRejected=true;return p;}Rank18 R=blockExtend(e,m.rank,id,m,c,x);assert(R.n==m.rank.n+1);auto&r=m.rep[m.rank.n];r={m.units*2*d,w,p};store(r,w);m.units+=w/2;m.rank=R;c.peakRank=std::max(c.peakRank,U(R.n));c.peakPayload=std::max(c.peakPayload,U(m.units*2*d));if(m.budgetRejected)++c.afterReject;return p;}
 Pair serve19(const Event&e,int id){if(mode<5)return serve(e,id);const auto&q=e.q[id];if(q.nz.empty())return {};for(int i=0;i<m.ns;++i){int j=m.seen[i];if(proportional(e.q[j],q,c)){++c.propHits;return scale(m.values[j],e.q[j],q);}}Pair p;I F=forwardQuote(e,id);int r=m.rank.n;bool test=r>0,admit=r<cap&&m.units<unitsBudget;
  if(mode>=6&&F<8*I(d)){++x.skipCheap;test=admit=false;}
  else if(mode>=6&&test&&F<relationQuote(r)){++x.skipCheap;test=admit=false;}
  // Once saturated, throttle discovery after four consecutive failed probes. Resume after two classes.
  if(mode==7&&test&&!admit&&cool>0){--cool;++x.skipProbe;test=false;}
  if(test){++x.probeTests;if(related(e,m.rank,id,m,c,true)){++c.span;++hits;misses=cool=0;p=combine();m.seen[m.ns++]=id;m.values[id]=p;return p;}if(admit)misses=0;else if(mode==7&&++misses>=4){cool=2;misses=0;}}
  // Current-query quote only; observed hits provide limited amortization credit.
  // If a nonempty dictionary was not tested, do not attempt an unchecked rank extension.
  if(admit&&(!r||test)){I Q=admissionQuote(r);x.admitQuote+=U(Q);I budget=F;if(mode==7){budget*=1+std::min(3,hits);if(budget>=Q&&F<Q)++x.creditUses;}
   if(mode<6||Q<=budget)p=acquire19(e,id);else{++x.skipAdmission;p=direct(e,id);}}
  else{++c.fullDirect;p=direct(e,id);}m.seen[m.ns++]=id;m.values[id]=p;return p;
 }
};
struct Run19{Count18 c;Extra x;U ns,cpu,reserved;std::array<Result,NC>out;};
std::vector<Event> fixture19(int d,int seed,int sh){if(sh<11)return fixtures(d,seed,sh);auto ev=fixtures(d,seed,sh==11?3:2);U rng=U(seed)+sh*2000+d;for(auto&e:ev){auto old=e.q;W eta=mass(e.f);if(sh==11){ // Plane-eight prefix; four independent outsiders; late combinations of initial rows.
  for(int i=0;i<8;++i)e.q[i]=old[i];
  for(int i=8;i<12;++i){auto h=std::vector<I>(d);for(int j=0;j<d;++j)h[j]=I(step(rng)%11)-5;for(int j=0;j<12;++j)h[j]=i==j;e.q[i]=query(h,eta);}
  for(int i=12;i<16;++i){auto h=old[i-12].h;for(int j=0;j<d;++j)h[j]+=old[i-8].h[j];e.q[i]=query(h,eta);}
 }else{ // Cheap coordinate queries interspersed with dense rank-six queries, fixed dense operator.
  for(int i=0;i<16;++i){if(i%3==0){std::vector<I> h(d);h[16+i]=1;e.q[i]=query(h,eta);}else e.q[i]=old[i];}}
 }return ev;}
Run19 run19(int d,int a,const std::vector<Event>&ev,const Basis&b){auto start=std::chrono::steady_clock::now();U cpu=cpuns();State19 s(d,a,b);Run19 r{};for(int t=0;t<NB;++t){s.reset19();for(int i=0;i<NQ;++i){auto p=s.serve19(ev[t],i);auto D=ev[t].q[i].D;assert(p.r>=0&&200*p.r<=D);r.out[t*NQ+i]={p,D};}}r.c=s.c;r.x=s.x;r.reserved=s.reserved19();r.cpu=cpuns()-cpu;r.ns=std::chrono::duration_cast<std::chrono::nanoseconds>(std::chrono::steady_clock::now()-start).count();return r;}
void printExtra(const Extra&x){for(U v:{x.updateBuilds,x.updateTerms,x.updateDivisions,x.identityChecks,x.skipCheap,x.skipProbe,x.skipAdmission,x.probeTests,x.creditUses,x.admitQuote})std::cout<<','<<v;}
// Independent block-extension audit on bounded arbitrary rows, including dependent attempts and negative pivots.
void blockAudit(){U s=190999;Count18 c{};Extra x{};U checks=0,dep=0;for(int t=0;t<256;++t){Event e;e.f.resize(16);Meta18 m{},v{};Rank18 r{},q{};for(int i=0;i<8;++i){std::vector<I> h(16);for(I&z:h)z=I(step(s)%11)-5;if(i==3&&t%4==0)h=e.q[1].h;else if(t%2==0){for(int j=0;j<8;++j)h[j]=0;h[i]=t%4?1:-2;}e.q[i]=query(h,1);if(e.q[i].nz.empty())continue;auto a=blockExtend(e,r,i,m,c,x),b=extend(e,q,i,v,c,true);assert(a.n==b.n);if(!a.n){++dep;continue;}assert(a.D==b.D&&a.cols==b.cols&&a.ids==b.ids);for(int j=0;j<a.n;++j)for(int k=0;k<a.n;++k){assert(a.adj[j][k]==b.adj[j][k]);++checks;}r=a;q=b;}}std::cerr<<"block_audit_checks="<<checks<<" dependent="<<dep<<"\n";}
}
int main(int argc,char**argv){using namespace tg19;assert(argc>=3);int reps=std::stoi(argv[1]);assert(reps>0);bool audit=std::string(argv[2])=="audit";std::string path=argc>3?argv[3]:"../tg17/basis.tsv";auto b16=load(16,path);tg18::codecAudit(b16);blockAudit();cpu_set_t s;CPU_ZERO(&s);assert(sched_getaffinity(0,sizeof(s),&s)==0);int cpu=0;while(cpu<CPU_SETSIZE&&!CPU_ISSET(cpu,&s))++cpu;assert(cpu<CPU_SETSIZE);CPU_ZERO(&s);CPU_SET(cpu,&s);assert(sched_setaffinity(0,sizeof(s),&s)==0);std::cerr<<"cpu="<<cpu<<" sizeof_state="<<sizeof(State19)<<" sizeof_run="<<sizeof(Run19)<<"\n";
 std::cout<<"d,seed,shape,arm,rep,ns,cpu_ns,reserved,digest,conv,propVisits,propHits,span,pivotVisits,certVisits,radVisits,detCalls,adjBuilds,weightTerms,rangeVisits,storeVisits,loadVisits,rejectWidth,rejectBudget,fullDirect,pub16,pub32,pub64,peakRank,peakPayload,maxAbs,afterReject,updateBuilds,updateTerms,updateDivisions,identityChecks,skipCheap,skipProbe,skipAdmission,probeTests,creditUses,admitQuote\n";
 for(int d:{128,512}){auto b=load(d,path);for(int seed:{190801,190802})for(int sh=0;sh<NF19;++sh){auto ev=fixture19(d,seed,sh);for(const auto&e:ev)for(const auto&q:e.q)for(I h:q.h)assert(h>=-50&&h<=50);auto ref=reference(d,ev,b,audit);U h=digest(ref);for(int rep=0;rep<reps;++rep){std::array<int,NA19>order;std::iota(order.begin(),order.end(),0);std::mt19937 g(seed+d+1000*sh+rep);std::shuffle(order.begin(),order.end(),g);for(int a:order){auto r=run19(d,a,ev,b);assert(r.out==ref);assert(digest(r.out)==h);assert(r.c.peakPayload<=r.reserved-sizeof(State19)-6*d*sizeof(I));std::cout<<d<<','<<seed<<','<<shapeNames[sh]<<','<<armnames[a]<<','<<rep<<','<<r.ns<<','<<r.cpu<<','<<r.reserved<<','<<h;tg18::print(r.c);printExtra(r.x);std::cout<<'\n';}}}}
}

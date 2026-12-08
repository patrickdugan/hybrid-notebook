// TG-17: native bounded exact synthetic signed-shift observable dictionaries.
#include <algorithm>
#include <array>
#include <bit>
#include <cassert>
#include <chrono>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <iostream>
#include <limits>
#include <memory>
#include <numeric>
#include <random>
#include <string>
#include <vector>
#include <sched.h>
#include <time.h>
#include <boost/multiprecision/cpp_int.hpp>
using I=int64_t;using U=uint64_t;using W=boost::multiprecision::int256_t;using H=__int128_t;
constexpr int NQ=16,NB=4,NC=NB*NQ,MAXR=4;
struct Pair {W m{},r{};bool operator==(const Pair&)const=default;};
struct Result{Pair a;W D{};bool operator==(const Result&)const=default;};
struct Basis{std::vector<W> m,r;};
W ab(W v){return v<0?-v:v;}
U step(U&s){s+=0x9e3779b97f4a7c15ULL;U x=s;x=(x^(x>>30))*0xbf58476d1ce4e5b9ULL;x=(x^(x>>27))*0x94d049bb133111ebULL;return x^(x>>31);}
Basis load(int d,const std::string&path){std::ifstream f(path);assert(f);Basis b;int n,i;std::string m,r;while(f>>n>>i>>m>>r)if(n==d){assert(i==(int)b.m.size());b.m.emplace_back(m);b.r.emplace_back(r);assert(b.r.back()>=0);}assert((int)b.m.size()==d);return b;}
struct Query{std::vector<I> h;std::vector<int> nz;W D;};
struct Event{std::vector<I> f;std::vector<int> nz;std::array<Query,NQ> q;};
std::vector<int> nonzero(const std::vector<I>&v){std::vector<int>a;for(int i=0;i<(int)v.size();++i)if(v[i])a.push_back(i);return a;}
W mass(const std::vector<I>&v){W s=0;for(I x:v)s+=x<0?-x:x;return s;}
Query query(const std::vector<I>&h,const W&eta){return {h,nonzero(h),(W(1)<<97)*eta*mass(h)};}
const char* shapes[]={"stable","switch","cold","return","alternating","early","sparse","full","overflow","mixedwidth"};
const char* arms[]={"forward","guard","fixed2_64","fixed2_32","fixed3_64","fixed4_64","fixed4_32","adaptive","turn25_64"};
constexpr int NS=10,NA=9;
std::vector<Event> fixture(int d,int seed,int shape){U s=U(seed)+1000*d+shape;std::vector<Event> ev(NB);std::vector<int> J(d);std::iota(J.begin(),J.end(),0);for(int j=4;j<d;++j)std::swap(J[j],J[j+step(s)%(d-j)]);auto gen=[&](bool sp,int bound){std::vector<I> v(d);for(int j=0;j<(sp?d/16:d);++j){I x=1+step(s)%bound;v[J[j]]=step(s)%2?x:-x;}return v;};std::vector<I> f;
 const int wt[NQ][2]={{2,0},{0,3},{1,1},{1,-1},{2,1},{1,2},{-2,1},{3,-2},{-3,1},{1,-3},{2,3},{3,1},{-1,3},{3,2},{-2,3},{3,-1}};
 for(int t=0;t<NB;++t){bool sp=shape==6;if(!t||(shape!=0&&shape!=7)){f=gen(sp,5);for(auto& x:f)x*=2;if(shape>=8){std::fill(f.begin(),f.end(),0);f[0]=I(1)<<(shape==8?31:30);}}
  auto& e=ev[t];e.f=f;e.nz=nonzero(f);W eta=mass(f);std::array<std::vector<I>,NQ> hs;
  if(shape==7){for(int i=0;i<NQ;++i){hs[i]=gen(false,5);for(int j=0;j<NQ;++j)hs[i][j]=i==j;}}
  else{auto a=gen(sp,shape==9?1:5),b=gen(sp,shape==9?1:5),c=gen(sp,shape==9?4:5),u=gen(sp,shape==9?4:5);for(int j=0;j<4;++j){a[j]=j==0;b[j]=j==1;c[j]=j==2;u[j]=j==3;}std::array<std::vector<I>,NQ>P,Q;for(int i=0;i<NQ;++i){P[i].resize(d);Q[i].resize(d);int x=wt[i][0],y=wt[i][1];if(shape==9&&i<2){x=i==0;y=i==1;}for(int j=0;j<d;++j){P[i][j]=x*a[j]+y*b[j];Q[i][j]=wt[i][0]*c[j]+wt[i][1]*u[j];}}
   if(shape==0)hs=P;else if(shape==1||shape==6||shape>=8){for(int i=0;i<NQ;++i)hs[i]=i<6?P[i]:Q[i-6];}else if(shape==2){for(int i=0;i<NQ;++i)hs[i]=i<2?P[i]:Q[i-2];}else if(shape==3){for(int i=0;i<NQ;++i)hs[i]=i<5?P[i]:i<11?Q[i-5]:P[i-6];}else if(shape==4){for(int i=0;i<NQ;++i)hs[i]=(i%2?Q:P)[i/2];}else {hs[0]=P[0];hs[1]=Q[0];for(int i=2;i<NQ;++i)hs[i]=P[i-1];}
   // Independently permuted half of the stable/alternating controls.
   if(t%2 && (shape==0||shape==4))for(int j=NQ-1;j>0;--j)std::swap(hs[j],hs[step(s)%(j+1)]);
  }for(int i=0;i<NQ;++i)e.q[i]=query(hs[i],eta);
 }return ev;}
// All production convolution arrays are allocated in the common 6*d int64 work arena.
I kscore(int n){return n<=16?3*n*n+2*n:3*kscore(n/2)+14*n;}
void karat(const I*a,const I*b,int n,I*z,I*scratch){std::fill_n(z,2*n,I(0));if(n<=16){for(int i=0;i<n;++i)for(int j=0;j<n;++j)z[i+j]+=a[i]*b[j];return;}int k=n/2;karat(a,b,k,z,scratch);karat(a+k,b+k,k,z+n,scratch);I*aa=scratch,*bb=aa+k,*cross=bb+k;for(int i=0;i<k;++i){aa[i]=a[i]+a[i+k];bb[i]=b[i]+b[i+k];}karat(aa,bb,k,cross,scratch+2*n);for(int i=0;i<n;++i)cross[i]-=z[i]+z[n+i];for(int i=0;i<n;++i)z[k+i]+=cross[i];}
void convolve(const Event&e,const Query&q,I*z,int d){if(3*I(e.nz.size())*I(q.nz.size())+d<=kscore(d)+3*d){std::fill_n(z,d,I(0));for(int i:e.nz)for(int j:q.nz){int k=i+j;z[k%d]+=(k>=d?-e.f[i]:e.f[i])*q.h[j];}}else{karat(e.f.data(),q.h.data(),d,z,z+2*d);for(int j=0;j<d;++j)z[j]-=z[j+d];}}
void school(const Event&e,const Query&q,I*z,int d){std::fill_n(z,d,I(0));for(int i=0;i<d;++i)for(int j=0;j<d;++j){int k=i+j;z[k%d]+=(k>=d?-e.f[i]:e.f[i])*q.h[j];}}
Pair dot(const I*z,const Basis&b,int d){Pair p;for(int j=0;j<d;++j)if(z[j]){p.m+=W(z[j])*b.m[j];p.r+=W(z[j]<0?-z[j]:z[j])*b.r[j];}return p;}
struct Count{U conv=0,prop=0,propHits=0,span=0,pivot=0,cert=0,rad=0,pack=0,load=0,overflow=0,rejected=0,narrow=0,wide=0,rebuild=0,single=0,turns=0,candidates=0,shadow=0,capReject=0,prefix=0,maxCapPPM=0,peakRank=0,peakPayload=0;};
struct Rank{std::array<int,4> ids{},cols{};int n=0;I D=1;};
using Mat=std::array<std::array<I,4>,4>;
struct Rep{int id=-1,off=0,width=0;Pair p;};
struct Meta{Rank rank,shadowRank;std::array<Rep,4> rep;std::array<int,NQ> seen{};std::array<Pair,NQ> values{};int ns=0,units=0;std::array<int,3> prob{};int np=0,last=-1,shadowHits=0;bool shadowActive=false;Mat matrix{};std::array<I,4> w{};};
I det2(I a,I b,I c,I d){return a*d-b*c;}
I det3(const Mat&m,int a,int b,int c){return m[1][a]*det2(m[2][b],m[2][c],m[3][b],m[3][c])-m[1][b]*det2(m[2][a],m[2][c],m[3][a],m[3][c])+m[1][c]*det2(m[2][a],m[2][b],m[3][a],m[3][b]);}
I determinant(const Mat&m,int n){if(n==1)return m[0][0];if(n==2)return det2(m[0][0],m[0][1],m[1][0],m[1][1]);if(n==3)return m[0][0]*det2(m[1][1],m[1][2],m[2][1],m[2][2])-m[0][1]*det2(m[1][0],m[1][2],m[2][0],m[2][2])+m[0][2]*det2(m[1][0],m[1][1],m[2][0],m[2][1]);return m[0][0]*det3(m,1,2,3)-m[0][1]*det3(m,0,2,3)+m[0][2]*det3(m,0,1,3)-m[0][3]*det3(m,0,1,2);}
I minor(const Event&e,const Rank&r,Mat&m,int replace=-1,int id=-1){for(int i=0;i<r.n;++i)for(int j=0;j<r.n;++j)m[i][j]=e.q[j==replace?id:r.ids[j]].h[r.cols[i]];return determinant(m,r.n);}
Rank extend(const Event&e,const Rank&r,int id,Meta&m,Count&c){Rank a=r;a.ids[a.n++]=id;if(a.n==1){a.cols[0]=e.q[id].nz[0];a.D=e.q[id].h[a.cols[0]];return a;}for(int j=0;j<(int)e.f.size();++j){if(std::find(r.cols.begin(),r.cols.begin()+r.n,j)!=r.cols.begin()+r.n)continue;c.pivot++;a.cols[a.n-1]=j;a.D=minor(e,a,m.matrix);if(a.D)return a;}a.n=0;return a;}
Rank pairRank(const Event&e,int a,int b,Meta&m,Count&c){Rank r;return extend(e,extend(e,r,a,m,c),b,m,c);}
bool relation(const Event&e,const Rank&r,int id,Meta&m,Count&c){assert(r.n>=2&&r.D);I sign=r.D<0?-1:1,D=r.D*sign;for(int j=0;j<r.n;++j)m.w[j]=sign*minor(e,r,m.matrix,j,id);for(int i=0;i<(int)e.f.size();++i){I s=0;for(int j=0;j<r.n;++j)s+=m.w[j]*e.q[r.ids[j]].h[i];c.cert++;if(s!=D*e.q[id].h[i])return false;}return true;}
bool prop(const Query&a,const Query&b,Count&c){if(a.nz.size()!=b.nz.size())return false;assert(!a.nz.empty());I x=a.h[a.nz[0]],y=b.h[b.nz[0]];for(size_t j=0;j<a.nz.size();++j){c.prop++;int i=a.nz[j],k=b.nz[j];if(i!=k||a.h[i]*y!=b.h[k]*x)return false;}return true;}
Pair scale(const Pair&v,const Query&a,const Query&b){W x=a.h[a.nz[0]],y=b.h[b.nz[0]],m=v.m*y,r=v.r*ab(y);assert(m%x==0&&r%ab(x)==0);return {m/x,r/ab(x)};}
struct State{int d,arm,cap,unitsBudget;Meta m;Count c;std::unique_ptr<I[]> work;std::unique_ptr<unsigned char[]> payload;
 State(int n,int a):d(n),arm(a),cap(a==4?3:(a==5||a==6||a==7?4:(a<2?0:2))),unitsBudget(a<2?0:a==3?2:a==4?6:a==5?8:4),work(new I[6*n]),payload(unitsBudget?new unsigned char[unitsBudget*4*n]:nullptr){}
 U reserved()const{return sizeof(State)+U(6*d*sizeof(I))+U(unitsBudget*4*d);}
 void reset(){m=Meta{};}
 Pair direct(const Event&e,int id){c.conv++;convolve(e,e.q[id],work.get(),d);return dot(work.get(),bref(),d);}
 const Basis* bptr=nullptr;const Basis& bref()const{return *bptr;}
 bool fits32(I x){return x>=std::numeric_limits<int32_t>::min()&&x<=std::numeric_limits<int32_t>::max();}
 // Every narrower write is range-checked before publishing any representative.
 int choose(){if(arm==3||arm==6||arm==7){bool narrow=true;for(int j=0;j<d;++j){c.pack++;if(!fits32(work[j]))narrow=false;}if(narrow)return 4;c.overflow++;if(arm!=7)return 0;}return 8;}
 void store(Rep&r,int width){unsigned char*p=payload.get()+r.off;for(int j=0;j<d;++j){if(width==4){assert(fits32(work[j]));int32_t x=static_cast<int32_t>(work[j]);std::memcpy(p+4*j,&x,4);}else std::memcpy(p+8*j,&work[j],8);c.pack++;}r.width=width;if(width==4)c.narrow++;else c.wide++;}
 I get(const Rep&r,int j){c.load++;if(r.width==4){int32_t x;std::memcpy(&x,payload.get()+r.off+4*j,4);return x;}I x;std::memcpy(&x,payload.get()+r.off+8*j,8);return x;}
 Pair acquire(const Event&e,int id,Rank R){Pair p=direct(e,id);int width=choose();if(!width||m.units+width/4>unitsBudget){c.rejected++;return p;}assert(m.rank.n<cap&&R.n==m.rank.n+1);auto& r=m.rep[m.rank.n];r={id,m.units*4*d,width,p};store(r,width);m.units+=width/4;m.rank=R;c.peakRank=std::max(c.peakRank,U(R.n));c.peakPayload=std::max(c.peakPayload,U(m.units*4*d));return p;}
 Pair combine(const Rank&R,const std::array<I,4>&w){I sign=R.D<0?-1:1,D=R.D*sign;Pair p;for(int i=0;i<R.n;++i)p.m+=W(w[i])*m.rep[i].p.m;assert(p.m%D==0);p.m/=D;for(int j=0;j<d;++j){H z=0;for(int i=0;i<R.n;++i)z+=H(w[i])*get(m.rep[i],j);assert(z%D==0&&z/D>=std::numeric_limits<I>::min()&&z/D<=std::numeric_limits<I>::max());I v=I(z/D);c.rad++;p.r+=W(v<0?-v:v)*bref().r[j];}return p;}
 void addProb(int id){int k=0;for(int i=0;i<m.np;++i)if(m.prob[i]!=id)m.prob[k++]=m.prob[i];m.np=k;if(k==3){m.prob[0]=m.prob[1];m.prob[1]=m.prob[2];m.np=2;}m.prob[m.np++]=id;}
 void removeProb(int id){int k=0;for(int i=0;i<m.np;++i)if(m.prob[i]!=id)m.prob[k++]=m.prob[i];m.np=k;}
 void clearShadow(){m.shadowActive=false;m.last=-1;m.shadowHits=0;}
 // TG-16-style single swap then two-recurrence full turnover, with 25% unit cap.
 Pair turnMiss(const Event&e,int id,U Unew,U base){for(int i=m.np-1;i>=0;--i)for(int j=0;j<2;++j){int h=m.prob[i],keep=m.rep[j].id;c.candidates++;Rank T=pairRank(e,keep,h,m,c);if(T.n&&relation(e,T,id,m,c)&&m.w[0]&&m.w[1]){auto w=m.w;int old=m.rep[1-j].id;if(j){std::memmove(payload.get(),payload.get()+m.rep[j].off,8*d);m.rep[0]=m.rep[j];m.rep[0].off=0;}m.rank.n=1;m.rank.ids[0]=keep;m.units=2;acquire(e,h,T);c.rebuild++;c.single++;c.span++;removeProb(h);addProb(old);clearShadow();return combine(m.rank,w);}}
  bool hit=false;if(m.shadowActive){c.shadow++;hit=relation(e,m.shadowRank,id,m,c)&&m.w[0]&&m.w[1];if(hit)m.shadowHits++;}
  if(hit&&m.shadowHits>=2){if(4*(c.conv-base+2)<=5*Unew){auto w=m.w;auto R=m.shadowRank;int old0=m.rep[0].id,old1=m.rep[1].id;m.rank=Rank{};m.units=0;Rank T=extend(e,m.rank,R.ids[0],m,c);acquire(e,R.ids[0],T);acquire(e,R.ids[1],R);c.rebuild+=2;c.turns++;c.span++;removeProb(R.ids[0]);removeProb(R.ids[1]);addProb(old0);addProb(old1);clearShadow();return combine(m.rank,w);}c.capReject++;}
  if(!hit){Rank T=m.last>=0?pairRank(e,m.last,id,m,c):Rank{};m.shadowRank=T;m.shadowActive=T.n==2;m.shadowHits=0;}m.last=id;addProb(id);return direct(e,id);}
 Pair serve(const Event&e,int id,U base){const auto&q=e.q[id];if(q.nz.empty())return {};if(arm==0)return direct(e,id);for(int k=0;k<m.ns;++k){int j=m.seen[k];if(prop(e.q[j],q,c)){c.propHits++;return scale(m.values[j],e.q[j],q);}}Pair p;U unew=m.ns+1;
  if(arm==1)p=direct(e,id);else if(m.rank.n<2){Rank R=extend(e,m.rank,id,m,c);assert(R.n==m.rank.n+1);p=acquire(e,id,R);}else if(relation(e,m.rank,id,m,c)){c.span++;p=combine(m.rank,m.w);clearShadow();}else if(m.rank.n<cap&&m.units<unitsBudget){Rank R=extend(e,m.rank,id,m,c);assert(R.n==m.rank.n+1);p=acquire(e,id,R);}else if(arm==8)p=turnMiss(e,id,unew,base);else p=direct(e,id);
  m.seen[m.ns++]=id;m.values[id]=p;if(arm==8){U C=c.conv-base;assert(4*C<=5*unew);c.prefix++;c.maxCapPPM=std::max(c.maxCapPPM,(1000000*C+unew-1)/unew);}return p;}
};
struct Run{Count c;U ns,cpu,reserved;std::array<Result,NC> out;};
U cpuns(){timespec t{};assert(clock_gettime(CLOCK_PROCESS_CPUTIME_ID,&t)==0);return U(t.tv_sec)*1000000000+t.tv_nsec;}
Run run(int d,int arm,const std::vector<Event>&ev,const Basis&b){auto start=std::chrono::steady_clock::now();U cpu=cpuns();State s(d,arm);s.bptr=&b;Run r{};for(int t=0;t<NB;++t){s.reset();U base=s.c.conv;for(int i=0;i<NQ;++i){auto p=s.serve(ev[t],i,base);auto D=ev[t].q[i].D;assert(p.r>=0&&200*p.r<=D);r.out[t*NQ+i]={p,D};}}r.reserved=s.reserved();r.c=s.c;r.cpu=cpuns()-cpu;r.ns=std::chrono::duration_cast<std::chrono::nanoseconds>(std::chrono::steady_clock::now()-start).count();return r;}
std::array<Result,NC> reference(int d,const std::vector<Event>&ev,const Basis&b,bool audit){std::array<Result,NC>out;std::vector<I> z(d),x(6*d);for(int t=0;t<NB;++t)for(int i=0;i<NQ;++i){school(ev[t],ev[t].q[i],z.data(),d);if(audit){convolve(ev[t],ev[t].q[i],x.data(),d);assert(std::equal(z.begin(),z.end(),x.begin()));}out[t*NQ+i]={dot(z.data(),b,d),ev[t].q[i].D};}return out;}
U digest(const std::array<Result,NC>&out){U h=1469598103934665603ULL;for(auto&r:out)for(const W*v:{&r.a.m,&r.a.r,&r.D}){std::string s=v->str();for(unsigned char ch:s){h^=ch;h*=1099511628211ULL;}h^=255;h*=1099511628211ULL;}return h;}
void codecAudit(){for(I v:{I(std::numeric_limits<int32_t>::min())-1,I(std::numeric_limits<int32_t>::min()),I(-1),I(0),I(1),I(std::numeric_limits<int32_t>::max()),I(std::numeric_limits<int32_t>::max())+1}){State s(16,7);std::fill_n(s.work.get(),16,v);int w=s.choose();assert(w==(v>=std::numeric_limits<int32_t>::min()&&v<=std::numeric_limits<int32_t>::max()?4:8));Rep r;r.off=0;s.store(r,w);for(int j=0;j<16;++j)assert(s.get(r,j)==v);State narrow(16,6);std::fill_n(narrow.work.get(),16,v);assert(narrow.choose()==(w==4?4:0));}}
void printCount(const Count&c){for(U v:{c.conv,c.prop,c.propHits,c.span,c.pivot,c.cert,c.rad,c.pack,c.load,c.overflow,c.rejected,c.narrow,c.wide,c.rebuild,c.single,c.turns,c.candidates,c.shadow,c.capReject,c.prefix,c.maxCapPPM,c.peakRank,c.peakPayload})std::cout<<','<<v;}
int main(int argc,char**argv){assert(argc>=3);int reps=std::stoi(argv[1]);bool audit=std::string(argv[2])=="audit";std::string path=argc>3?argv[3]:"basis.tsv";codecAudit();cpu_set_t s;CPU_ZERO(&s);assert(sched_getaffinity(0,sizeof(s),&s)==0);int cpu=0;while(cpu<CPU_SETSIZE&&!CPU_ISSET(cpu,&s))++cpu;CPU_ZERO(&s);CPU_SET(cpu,&s);assert(sched_setaffinity(0,sizeof(s),&s)==0);std::cerr<<"cpu="<<cpu<<" sizeof_state="<<sizeof(State)<<" sizeof_meta="<<sizeof(Meta)<<" sizeof_run="<<sizeof(Run)<<"\n";
 std::cout<<"d,seed,shape,arm,rep,ns,cpu_ns,reserved,digest,conv,propVisits,propHits,span,pivotVisits,certVisits,radVisits,packVisits,loadVisits,overflow,rejected,narrow,wide,rebuild,single,turns,candidates,shadow,capReject,prefix,maxCapPPM,peakRank,peakPayload\n";
 for(int d:{128,512}){auto b=load(d,path);for(int seed:{170801,170802})for(int sh=0;sh<NS;++sh){auto ev=fixture(d,seed,sh);auto ref=reference(d,ev,b,audit);U h=digest(ref);for(int rep=0;rep<reps;++rep){std::array<int,NA>order;std::iota(order.begin(),order.end(),0);std::mt19937 g(seed+d+1000*sh+rep);std::shuffle(order.begin(),order.end(),g);for(int a:order){auto r=run(d,a,ev,b);assert(r.out==ref);assert(digest(r.out)==h);if(a>=2){assert(r.c.peakRank<=U(a==4?3:a==5||a==6||a==7?4:2));assert(r.c.peakPayload<=r.reserved-sizeof(State)-6*d*sizeof(I));}std::cout<<d<<','<<seed<<','<<shapes[sh]<<','<<arms[a]<<','<<rep<<','<<r.ns<<','<<r.cpu<<','<<r.reserved<<','<<h;printCount(r.c);std::cout<<'\n';}}}}
}

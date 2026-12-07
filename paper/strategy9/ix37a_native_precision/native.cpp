#include <boost/multiprecision/cpp_int.hpp>
#include <algorithm>
#include <array>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <map>
#include <numeric>
#include <string>
#include <vector>
#include <stdexcept>
#include <type_traits>
#include <limits>
using namespace std;using Z=boost::multiprecision::cpp_int;using I=__int128_t;using clockx=chrono::steady_clock;using V=vector<int64_t>;
const Z S=Z(1)<<96; static volatile uint64_t sink=0;
void need(bool x,const char*m){if(!x)throw runtime_error(m);} template<class F> int64_t timeit(F f){auto t=clockx::now();f();return chrono::duration_cast<chrono::nanoseconds>(clockx::now()-t).count();}
Z az(Z a){return a<0?-a:a;} Z maxz(Z a,Z b){return a>b?a:b;} Z minz(Z a,Z b){return a<b?a:b;} template<class T>T castz(const Z&a){if constexpr(is_same_v<T,Z>)return a;else return a.convert_to<T>();}
using Box=pair<Z,Z>; struct Roots{vector<Box>b;int64_t ns=0;};map<int,Roots> rootcache;
const Roots& roots(int L){auto it=rootcache.find(L);if(it!=rootcache.end())return it->second;Roots r;r.ns=timeit([&]{r.b={{S,S},{0,0}};for(int old=4;old<L;old*=2){vector<Box>v(old/2+1);for(int j=0;j<=old/2;j++){if(!(j&1)){v[j]=r.b[j/2];continue;}Box z=j<=old/4?r.b[j]:Box{-r.b[old/2-j].second,-r.b[old/2-j].first};Z a=(S+z.first)*S/2,b=(S+z.second)*S/2;Z lo=sqrt(a),hi=sqrt(b);if(hi*hi<b)++hi;v[j]={lo,hi};}r.b.swap(v);}});return rootcache.emplace(L,move(r)).first->second;}
struct Query{int64_t H,dc;Z D;vector<V>h;};struct Raw{int M;V w;};struct Case{string id;int L;bool prob;vector<Raw>raw;vector<Query>q;};
bool readcase(Case&c){int k,n,p;if(!(cin>>c.id>>c.L>>k>>n>>p))return false;c.prob=p;c.raw.resize(k);c.q.resize(n);for(auto&r:c.raw){cin>>r.M;r.w.resize(max(1,r.M/4));for(auto&x:r.w)cin>>x;}for(auto&q:c.q){cin>>q.H>>q.dc>>q.D;q.h.resize(k);for(int i=0;i<k;i++){q.h[i].resize(max(1,c.raw[i].M/4));for(auto&x:q.h[i])cin>>x;}}need(bool(cin),"input");return true;}
struct Shell{int d;vector<int>idx,sgn;V f;vector<pair<int,int64_t>>nz;int64_t eta=0,A=0;bool fast=false;};struct Plan{int M,q;int64_t W=0,E=0;vector<Shell>sh;};
int64_t kc(int n){return n<=16?3LL*n*n+2*n:3*kc(n/2)+14LL*n;}pair<int,int> fold(int64_t k,int M){k%=M;if(k<0)k+=M;k=min(k,int64_t(M)-k);if(k==M/4)return {-1,0};return k>M/4?pair<int,int>{int(M/2-k),-1}:pair<int,int>{int(k),1};}
Plan prep(const Raw&r,int L){Plan p;p.M=r.M;p.q=L/r.M;V w=r.w;for(auto x:w){need(x>=0,"negative weight");p.W+=x;}for(int N=r.M;N>=8;N/=2){Shell s;s.d=N/8;need(w.size()==size_t(2*s.d),"fold length");V alias(s.d);s.f.resize(s.d);int64_t u=1;for(int j=0;j<s.d;j++){auto[k,sg]=fold(u*(r.M/N),r.M);need(k>0,"basis");s.idx.push_back(k);s.sgn.push_back(sg);u=u*5%N;int64_t f=w[j]-w[j+s.d];s.f[j]=f;alias[j]=w[j]+w[j+s.d];s.eta+=abs(f);s.A=max(s.A,abs(f));if(f)s.nz.emplace_back(j,f);}need(u==1+N/2,"half turn");s.fast=kc(s.d)<3LL*s.d*s.nz.size()+s.d;p.E=max(p.E,s.eta);p.sh.push_back(move(s));w=move(alias);}need(w.size()==1&&w[0]==p.W,"alias");return p;}
Z guard(const Shell&s,Z C){Z A=s.A,v=maxz(A,maxz(C,Z(s.eta)*C));if(s.fast){int n=s.d;Z f=1;while(n>16){n/=2;f*=8;}v=maxz(v,2*n*A*C*f);v=maxz(v,Z(s.d)*maxz(A,C));}return v;}
template<class T> vector<T> karat(const vector<T>&a,const vector<T>&b){int n=a.size();vector<T>z(2*n);if(n<=16){for(int i=0;i<n;i++)for(int j=0;j<n;j++)z[i+j]+=a[i]*b[j];return z;}int k=n/2;vector<T>a0(a.begin(),a.begin()+k),a1(a.begin()+k,a.end()),b0(b.begin(),b.begin()+k),b1(b.begin()+k,b.end()),as(k),bs(k);for(int i=0;i<k;i++){as[i]=a0[i]+a1[i];bs[i]=b0[i]+b1[i];}auto p=karat(a0,b0),q=karat(a1,b1),r=karat(as,bs);for(int i=0;i<n;i++){z[i]+=p[i];z[i+n]+=q[i];z[i+k]+=r[i]-p[i]-q[i];}return z;}
template<class T>vector<T> action(const Shell&s,const vector<T>&h,bool transpose){int d=s.d;vector<T>z(d);if(s.nz.empty())return z;if(s.fast){vector<T>f(d);for(auto[j,a]:s.nz){int k=transpose&&j?d-j:j;f[k]=T(transpose&&j?-a:a);}auto v=karat(f,h);for(int i=0;i<d;i++)z[i]=v[i]-v[i+d];}else{for(auto[j,a]:s.nz){int k=transpose&&j?d-j:j;T w=transpose&&j?-a:a;for(int i=0;i<d;i++){int p=i+k;z[p%d]+=(p>=d?-w:w)*h[i];}}}return z;}
struct Context{const Case&c;vector<Plan>p;vector<int64_t>cosq;int b=0;int64_t Q=1,W=0,E=0;Z error=0,bound=0;int64_t rootns=0,prepns=0;bool rootcold=false;Context(const Case&x):c(x){prepns=timeit([&]{for(auto&r:c.raw){p.push_back(prep(r,c.L));W+=p.back().W;E+=p.back().E;}int64_t H=0,dc=0;Z D=1;for(auto&q:c.q){H=max(H,q.H);dc=max(dc,abs(q.dc));}int64_t calH=H;Z calDC=dc;if(c.prob){D=c.q[0].D;calDC=maxz(calDC,D/2);}else{D=W;H=1;calH=max<int64_t>(calH,31LL*max(1,c.L/4));} // synthetic D=W*H per query
 const Roots*rr=nullptr;Z width=0;if(E){rootcold=!rootcache.count(c.L);rr=&roots(c.L);rootns=rr->ns;for(auto&z:rr->b)width=maxz(width,z.second-z.first);}for(b=0;b<=32;b++){Z e=(S>>(b+1))+width;if(Z(E)*H*e*512<=S*D)break;}need(b<=32,"precision cap");Q=int64_t(1)<<b;cosq.assign(c.L/4,0);cosq[0]=Q;Z e=0;if(E){Z step=S/Q;for(int j=1;j<c.L/4;j++){auto [l,h]=rr->b[j];Z v=(l+(h-l)/2+step/2)/step;cosq[j]=v.convert_to<int64_t>();e=maxz(e,maxz(az(v*step-l),az(v*step-h)));}}error=Z(E)*e;
 for(auto&q:c.q){need(error*q.H*512<=S*q.D,"quantization certificate");bound=maxz(bound,(Z(abs(q.dc))+Z(W)*q.H)*Q);} // calibration histograms respect the same per-coordinate and total caps
 bound=maxz(bound,(calDC+Z(W)*calH)*Q);int64_t A=c.prob?calH:31;for(auto&q:c.q)for(auto&h:q.h)for(auto x:h)A=max(A,abs(x));
 for(auto&s:p)for(auto&t:s.sh)bound=maxz(bound,guard(t,max<int64_t>(Q,A)));
 });if(rootcold)prepns-=rootns; if(prepns<0)prepns=0;}};
// Native scalar contractions keep the directed certificate outside the timed kernel.
template<class T>struct Engine{const Context&x;using Vec=vector<T>;using Cache=vector<vector<pair<int,T>>>;Engine(const Context&y):x(y){}
 Vec basis(const Plan&p,const Shell&s,const V&h){Vec v(s.d);for(int j=0;j<s.d;j++)v[j]=T(h[s.idx[j]])*s.sgn[j];return v;}
 Vec cosine(const Plan&p,const Shell&s){Vec v(s.d);for(int j=0;j<s.d;j++)v[j]=T(x.cosq[s.idx[j]*p.q])*s.sgn[j];return v;}
 Cache build(){Cache c;for(auto&p:x.p){vector<pair<int,T>>v;if(p.W)v.emplace_back(0,T(p.W)*x.Q);for(auto&s:p.sh){if(!s.eta)continue;auto z=action(s,cosine(p,s),true);for(int j=0;j<s.d;j++)if(z[j])v.emplace_back(s.idx[j],z[j]*s.sgn[j]);}c.push_back(move(v));}return c;}
 T cached(const Cache&c,const Query&q){T z=T(q.dc)*x.Q;for(int i=0;i<int(c.size());i++)for(const auto&[j,a]:c[i])if(q.h[i][j])z+=a*T(q.h[i][j]);return z;}
 pair<T,Z> forward(const Query&q,bool screen){T z=T(q.dc)*x.Q;Z tail=0;for(int i=0;i<int(x.p.size());i++){auto&p=x.p[i];auto&h=q.h[i];z+=T(p.W)*h[0]*x.Q;for(auto&s:p.sh){if(!s.eta)continue;auto v=basis(p,s,h);if(screen){int64_t l1=0;for(int j=0;j<s.d;j++)l1+=abs(h[s.idx[j]]);Z b=Z(s.eta)*l1*S;if((tail+b)*512<=S*q.D){tail+=b;continue;}}auto a=action(s,v,false),c=cosine(p,s);for(int j=0;j<s.d;j++)z+=a[j]*c[j];}}return {z,tail};}
 Box exact(const Query&q){vector<Z>a(x.c.L/4);a[0]=q.dc;for(int i=0;i<int(x.p.size());i++){auto&p=x.p[i];auto&h=q.h[i];a[0]+=Z(p.W)*h[0];for(auto&s:p.sh){if(!s.eta)continue;auto v=action(s,basis(p,s,h),false);for(int j=0;j<s.d;j++)a[s.idx[j]*p.q]+=Z(v[j])*s.sgn[j];}}Z lo=a[0]*S,hi=lo;for(int j=1;j<int(a.size());j++)if(a[j]!=0){const auto&b=roots(x.c.L).b[j];lo+=a[j]*(a[j]<0?b.second:b.first);hi+=a[j]*(a[j]<0?b.first:b.second);}if(x.c.prob){lo=maxz(0,lo);hi=minz(S*q.D,hi);}return {lo,hi};}
 Box cert(T z,const Query&q,Z tail=0,bool validate=true){Z c=Z(z)*(S/x.Q),r=x.error*q.H+tail;Box a={c-r,c+r};if(x.c.prob){a.first=maxz(0,a.first);a.second=minz(S*q.D,a.second);}if(validate)need(a.first<=a.second&&100*(a.second-a.first)<=S*q.D,"radius");return a;}
 void check(const Query&q,T z,Z tail,const Box&ref){auto a=cert(z,q,tail);need(a.first<=ref.first&&a.second>=ref.second,"reference containment");}
};
// New seeded calibration histograms, from shape and public input caps only.
Query calibration(const Context&x,uint32_t seed){Query q;auto&c=x.c;q.H=0;q.dc=0;int64_t cap=0;for(auto&r:c.q)cap=max(cap,r.H);q.h.resize(x.p.size());for(int i=0;i<int(x.p.size());i++){auto&h=q.h[i];h.resize(max(1,x.p[i].M/4));if(c.prob){for(int64_t j=0;j<cap;j++){seed=1664525u*seed+1013904223u;int k=seed%h.size();seed=1664525u*seed+1013904223u;h[k]+=((seed>>16)&1)?1:-1;}}else{for(auto&v:h){seed=1664525u*seed+1013904223u;v=int(seed%63)-31;}}int64_t H=0;for(auto v:h)H+=abs(v);q.H=max(q.H,H);}q.D=c.prob?c.q[0].D:maxz(1,Z(x.W)*q.H);if(c.prob)q.dc=(q.D/2).convert_to<int64_t>();return q;}
template<class T>uint64_t consume(const T&z){if constexpr(is_same_v<T,Z>)return (z&((Z(1)<<64)-1)).template convert_to<uint64_t>();else return static_cast<uint64_t>(z);}
template<class T>void bench(const Context&x,const string&type,int reps){Engine<T> e(x);auto&c=x.c;vector<Box>refs;for(int j=0;j<int(c.q.size());j++){auto&q=c.q[j];auto ref=e.exact(q);refs.push_back(ref);auto [z,t]=e.forward(q,false);auto [u,v]=e.forward(q,true);auto a=e.build();need(e.cached(a,q)==z,"adjoint center");e.check(q,z,0,ref);e.check(q,u,v,ref);auto cert=e.cert(z,q);auto screened=e.cert(u,q,v);cout<<"B "<<c.id<<' '<<j<<' '<<cert.first<<' '<<cert.second<<' '<<screened.first<<' '<<screened.second<<'\n';cout<<"R "<<c.id<<' '<<j<<' '<<ref.first<<' '<<ref.second<<' '<<S*q.D<<'\n';}
 vector<int64_t> ft,ct;int64_t bt=0,cal=0;cal=timeit([&]{typename Engine<T>::Cache cache;bt=timeit([&]{cache=e.build();});for(int k=0;k<2;k++){auto q=calibration(x,812731u+unsigned(k));T z{};ft.push_back(timeit([&]{z=e.forward(q,false).first;e.cert(z,q,0,false);}));sink^=consume(z);ct.push_back(timeit([&]{z=e.cached(cache,q);e.cert(z,q,0,false);}));sink^=consume(z);}});
 int64_t fl=max<int64_t>(1,*min_element(ft.begin(),ft.end())*4/5),fu=*max_element(ft.begin(),ft.end())*5/4+1,cu=*max_element(ct.begin(),ct.end())*5/4+1,bu=bt*5/4+1;
 cout<<"C "<<c.id<<' '<<type<<' '<<x.b<<' '<<x.bound<<' '<<x.prepns<<' '<<x.rootns<<' '<<cal<<' '<<fl<<' '<<fu<<' '<<cu<<' '<<bu<<'\n';
 for(int rep=0;rep<reps;rep++){vector<int64_t>f(c.q.size()),s(f.size()),a(f.size()),ctl(f.size());int64_t build=0,actualBuild=0;bool bought=false;int quoteViol=0,capViol=0,internalViol=0;int64_t spent=0,cf=0;typename Engine<T>::Cache cache;
  auto forwardArm=[&]{for(int j=0;j<int(f.size());j++){T z{};f[j]=timeit([&]{z=e.forward(c.q[j],false).first;e.cert(z,c.q[j]);});sink^=consume(z);e.check(c.q[j],z,0,refs[j]);}};
  auto screenArm=[&]{for(int j=0;j<int(s.size());j++){pair<T,Z>z;s[j]=timeit([&]{z=e.forward(c.q[j],true);e.cert(z.first,c.q[j],z.second);});sink^=consume(z.first);e.check(c.q[j],z.first,z.second,refs[j]);}};
  auto cacheArm=[&]{typename Engine<T>::Cache cc;build=timeit([&]{cc=e.build();});for(int j=0;j<int(a.size());j++){T z{};a[j]=timeit([&]{z=e.cached(cc,c.q[j]);e.cert(z,c.q[j]);});sink^=consume(z);e.check(c.q[j],z,0,refs[j]);}};
  auto controllerArm=[&]{for(int j=0;j<int(f.size());j++){T z{};int64_t bnow=0,service=0;bool just=false;ctl[j]=timeit([&]{if(!bought&&cu<fl&&spent+bu+cu<=5LL*(j+1)*fl/4){bnow=timeit([&]{cache=e.build();});bought=true;just=true;actualBuild+=bnow;}if(bought)service=timeit([&]{z=e.cached(cache,c.q[j]);e.cert(z,c.q[j]);});else service=timeit([&]{z=e.forward(c.q[j],false).first;e.cert(z,c.q[j]);});});sink^=consume(z);e.check(c.q[j],z,0,refs[j]);spent+=ctl[j];quoteViol+=int(bought?service>cu:service<fl||service>fu)+int(just&&bnow>bu);internalViol+=spent*4>5LL*(j+1)*fl;}};
  for(int t=0;t<4;t++){int k=(t+rep)%4;if(k==0)forwardArm();else if(k==1)screenArm();else if(k==2)cacheArm();else controllerArm();}int64_t ac=0;for(int j=0;j<int(f.size());j++){ac+=ctl[j];cf+=f[j];capViol+=ac*4>cf*5;}
  cout<<"T "<<c.id<<' '<<rep<<' '<<build<<' '<<actualBuild<<' '<<bought<<' '<<quoteViol<<' '<<capViol<<' '<<internalViol;for(auto*v:{&f,&s,&a,&ctl})for(auto t:*v)cout<<' '<<t;cout<<'\n';
 }
}
int main(int argc,char**argv){int reps=argc>1?stoi(argv[1]):3;try{Case c;while(readcase(c)){Context x(c);if(x.bound<=(Z(1)<<31)-1)bench<int32_t>(x,"i32",reps);else if(x.bound<=(Z(1)<<63)-1)bench<int64_t>(x,"i64",reps);else if(x.bound<=(Z(1)<<127)-1)bench<I>(x,"i128",reps);else bench<Z>(x,"bigint",reps);cout.flush();}}catch(const exception&e){cerr<<e.what()<<'\n';return 1;}return 0;}

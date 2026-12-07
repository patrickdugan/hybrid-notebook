// Compose the pinned IX-38a and IX-37a native kernels.
#define Case RadCase
#define V RadV
#define I RadI
#define need radNeed
#define sink radSink
#define main radon_parent_main
#include "../ix38a_dyadic_radon/radon.cpp"
#undef main
#undef sink
#undef need
#undef I
#undef V
#undef Case
#define main precision_parent_main
#include "../ix37a_native_precision/native.cpp"
#undef main
struct Batch { Case proto; vector<RadCase> masks; };
struct Rule { int density=0, radix=1000000, real=0, agg=100, cache=1000000, screen=0; };
struct HF { int density, ratio, real; int64_t raw, agg; bool multi; };
struct AF { int64_t effort; int symmetry,n; bool zero; };
const vector<int> histArms={0,1,2,3,5,6};
struct Report { vector<Box> boxes; vector<vector<V>> hist; int ha=-1,aa=-1,bits=0,type=0; int64_t projection=0,prepare=0,action=0,selector=0,total=0; };
bool readBatch(Batch&b){
 int k,n,prob;auto&c=b.proto;if(!(cin>>c.id>>c.L>>k>>n>>prob))return false;
 need(c.L>=8&&c.L<=512&&!(c.L&(c.L-1))&&k>=1&&k<=1600&&n>=1&&n<=8,"batch caps");
 c.prob=prob;c.raw.assign(k,{});c.q.assign(n,{});b.masks.assign(n,{});vector<Dir> dirs(k);int64_t W=0;
 for(int i=0;i<k;i++){auto&d=dirs[i];cin>>d.M>>d.a>>d.b;need(d.M>=2&&d.M<=c.L&&!(d.M&(d.M-1))&&d.a>=0&&d.a<d.M&&d.b>=0&&d.b<d.M&&((d.a|d.b)&1),"direction");auto&r=c.raw[i];r.M=d.M;r.w.resize(max(1,d.M/4));for(auto&w:r.w){cin>>w;need(w>=0&&w<=1000000,"weight cap");W+=w;}}
 need(W>0&&W<=100000000,"total weight cap");
 for(int j=0;j<n;j++){auto&q=c.q[j];auto&m=b.masks[j];int P;cin>>q.H>>q.dc>>q.D>>m.sign>>P;need(P>=0&&P<=c.L*c.L&&q.H==P&&q.dc>=0&&q.dc<=int64_t(c.L)*c.L*c.L*c.L&&q.D>0&&q.D<=(Z(1)<<60),"query cap");need(m.sign==1||m.sign==-1,"mask sign");m.L=c.L;m.id=c.id+"-"+to_string(j);m.d=dirs;m.p.reserve(P);vector<bool> seen(c.L*c.L);for(int i=0;i<P;i++){int x;cin>>x;need(x>=0&&x<c.L*c.L&&!seen[x],"unique cell");seen[x]=true;m.p.push_back({x%c.L,x/c.L,1});}}
 need(bool(cin),"input");return true;
}
HF hfeatures(const Batch&b){int L=b.proto.L,log=0;for(int v=L;v>1;v/=2)log++;int64_t P=0,K=b.proto.raw.size(),n=b.masks.size(),ms=0;map<int,int> counts;for(auto&m:b.masks)P+=m.p.size();for(auto&r:b.proto.raw){counts[r.M]++;ms+=r.M;}int64_t raw=P*K+n*ms,agg=n*ms;for(auto[M,k]:counts){if(M==L)agg+=P*(k+1);else agg+=P+n*int64_t(M)*M+k*min(P,n*int64_t(M)*M);}return{int(1000*P/(n*L*L)),int(1000*P*K/(n*L*L*log)),int(1000*P*K/(n*ms)),raw,agg,counts.size()>1};}
int chooseHist(HF h,const Rule&r){if(h.density>=r.density&&h.ratio>=r.radix)return h.multi?6:5;if(h.agg*100<r.agg*h.raw)return h.real<r.real?2:3;return h.real<r.real?0:1;}
AF afeatures(const Context&x){int64_t effort=0,H=0;Z D=x.c.q[0].D;for(auto&p:x.p)for(auto&s:p.sh)if(s.eta){int64_t sparse=3LL*s.d*s.nz.size();effort+=s.fast?kc(s.d):sparse;}for(auto&q:x.c.q){H=max(H,q.H);D=minz(D,q.D);}int symmetry=(minz(Z(1000000000),Z(x.E)*H*1000000/D)).convert_to<int>();return{effort,symmetry,int(x.c.q.size()),x.E==0};}
int chooseAction(AF a,const Rule&r){if(a.zero)return 0;if(a.symmetry<=r.screen)return 1;if(a.n>=2&&a.effort*(a.n-1)>=r.cache)return 2;return 0;}
template<class T>void applyBatch(const Context&x,int aa,Report&r){Engine<T>e(x);typename Engine<T>::Cache cache;if(aa==2)cache=e.build();for(auto&q:x.c.q){if(aa==2)r.boxes.push_back(e.cert(e.cached(cache,q),q));else{auto[z,t]=e.forward(q,aa==1);r.boxes.push_back(e.cert(z,q,t));}}}
Report execute(const Batch&b,int ha,int aa,const Rule&r){
 Report z;rootcache.clear();auto begin=clockx::now();
 if(ha<0)z.selector+=timeit([&]{ha=chooseHist(hfeatures(b),r);});z.ha=ha;
 {Case c=b.proto;z.projection=timeit([&]{for(size_t i=0;i<b.masks.size();i++){Work w;auto h=run(b.masks[i],ha,w,false);c.q[i].h.reserve(h.size());for(auto&v:h)c.q[i].h.emplace_back(v.begin(),v.end());}});
 auto start=clockx::now();Context x(c);z.prepare=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-start).count();z.bits=x.b;
 if(aa<0)z.selector+=timeit([&]{aa=chooseAction(afeatures(x),r);});z.aa=aa;
 z.action=timeit([&]{if(x.bound<=(Z(1)<<31)-1){z.type=32;applyBatch<int32_t>(x,aa,z);}else if(x.bound<=(Z(1)<<63)-1){z.type=64;applyBatch<int64_t>(x,aa,z);}else if(x.bound<=(Z(1)<<127)-1){z.type=128;applyBatch<I>(x,aa,z);}else{z.type=0;applyBatch<Z>(x,aa,z);}});
 for(auto&q:c.q)z.hist.push_back(move(q.h));}
 rootcache.clear();z.total=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-begin).count();return z;
}
struct Ref{vector<Box>boxes;vector<vector<V>>hist;HF hf;AF af;};
Ref reference(const Batch&b){Case c=b.proto;Ref r;r.hf=hfeatures(b);for(size_t i=0;i<b.masks.size();i++){Work w;auto h=run(b.masks[i],1,w);for(auto&v:h)c.q[i].h.emplace_back(v.begin(),v.end());r.hist.push_back(c.q[i].h);}Context x(c);r.af=afeatures(x);Engine<Z>e(x);for(auto&q:c.q)r.boxes.push_back(e.exact(q));return r;}
void verify(const Batch&b,const Ref&r,const Report&z){need(z.hist==r.hist&&z.boxes.size()==r.boxes.size(),"histogram match");for(size_t j=0;j<r.boxes.size();j++){auto&a=z.boxes[j];auto&ref=r.boxes[j];need(a.first<=ref.first&&a.second>=ref.second&&a.first<=a.second&&100*(a.second-a.first)<=S*b.proto.q[j].D,"interval containment/radius");}}
int main(int argc,char**argv){try{int reps=argc>1?stoi(argv[1]):3;need(reps>=1&&reps<=7,"reps");Rule r;bool selection=argc==8;if(selection){r.density=stoi(argv[2]);r.radix=stoi(argv[3]);r.real=stoi(argv[4]);r.agg=stoi(argv[5]);r.cache=stoi(argv[6]);r.screen=stoi(argv[7]);}else need(argc<=2,"rule args");Batch b;while(readBatch(b)){auto ref=reference(b);auto&h=ref.hf;auto&a=ref.af;cout<<"C "<<b.proto.id<<' '<<b.proto.L<<' '<<b.proto.raw.size()<<' '<<b.proto.q.size()<<' '<<h.density<<' '<<h.ratio<<' '<<h.real<<' '<<h.raw<<' '<<h.agg<<' '<<h.multi<<' '<<a.effort<<' '<<a.symmetry<<' '<<a.zero<<'\n';for(size_t j=0;j<ref.boxes.size();j++)cout<<"R "<<b.proto.id<<' '<<j<<' '<<ref.boxes[j].first<<' '<<ref.boxes[j].second<<' '<<S*b.proto.q[j].D<<'\n';vector<pair<int,int>>arms;for(int h0:histArms)for(int a0=0;a0<3;a0++)arms.push_back({h0,a0});if(selection)arms.push_back({-1,-1});for(int rep=0;rep<reps;rep++)for(size_t k=0;k<arms.size();k++){auto[h0,a0]=arms[(k+rep)%arms.size()];auto z=execute(b,h0,a0,r);verify(b,ref,z);string name=h0<0?"selector":to_string(h0)+"-"+to_string(a0);cout<<"T "<<b.proto.id<<' '<<rep<<' '<<name<<' '<<z.ha<<' '<<z.aa<<' '<<z.bits<<' '<<z.type<<' '<<z.projection<<' '<<z.prepare<<' '<<z.action<<' '<<z.selector<<' '<<z.total<<'\n';for(size_t j=0;j<z.boxes.size();j++)cout<<"B "<<b.proto.id<<' '<<rep<<' '<<name<<' '<<j<<' '<<z.boxes[j].first<<' '<<z.boxes[j].second<<'\n';}cout.flush();}}catch(const exception&e){cerr<<e.what()<<'\n';return 1;}return 0;}

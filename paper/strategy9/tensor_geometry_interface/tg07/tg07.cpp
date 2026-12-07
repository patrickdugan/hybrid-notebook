// TG-07: framed TCP fanout, using the pinned TG-06 integer reference.
#define main tg06_original_main
#include "../tg06/tg06.cpp"
#undef main
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <thread>
constexpr int NF=128,NQ=8,MW=4,HS=16,AS=16;
const char* arm_names[]={"full64","basis64","packedfull","packedbasis","packedpad"};
const char* mode_names[]={"prebuilt","materialized","direct"};
using Bytes=std::vector<unsigned char>;
using Clock=std::chrono::steady_clock;
struct Wire {int n,a,cw,rw,d,slots,record;I cb,rb;};
Wire wire(int n,int a){int k=n/4,cw=a<2?8:(n==16?5:6),rw=a<2?8:4,d=(a==0||a==2)?16:12,slots=a==4?16:d;return {n,a,cw,rw,d,slots,slots*(cw+rw),I(4*k*k)*1000000000,I(4*k*k)*999999};}
void put(unsigned char*& p,U x,int w){for(int i=0;i<w;++i)*p++=static_cast<unsigned char>(x>>(8*i));}
U get(const unsigned char*&p,int w){U x=0;for(int i=0;i<w;++i)x|=U(*p++)<<(8*i);return x;}
I signed_get(const unsigned char*&p,int w){U x=get(p,w);if(w<8&&(x>>(8*w-1)))x|=(~U(0))<<(8*w);return std::bit_cast<I>(x);}
void valid(const Wire&w,P z){assert(z[0]>=-w.cb&&z[0]<=w.cb&&z[1]>=0&&z[1]<=w.rb);}
void header(unsigned char*&p,const Wire&w,int off,int b){put(p,0x37304754,4);put(p,1,1);put(p,w.a,1);put(p,w.cw,1);put(p,w.rw,1);put(p,off,4);put(p,b,4);}
void check_header(const unsigned char*&p,const Wire&w,int off,int b){assert(get(p,4)==0x37304754&&get(p,1)==1&&get(p,1)==U(w.a)&&get(p,1)==U(w.cw)&&get(p,1)==U(w.rw)&&get(p,4)==U(off)&&get(p,4)==U(b));}
void encode(Bytes&buf,const Wire&w,int off,int b,int mode,const std::vector<Frame>&v,const std::vector<Row>&r){auto*p=buf.data();header(p,w,off,b);for(int k=0;k<b;++k){auto& f=v[off+k];for(int j=0;j<w.slots;++j){P z{};if(j<w.d)z=mode==2?dot(r[j],f.c):f.y[w.d==16?j:ids[j]];valid(w,z);put(p,U(z[0]),w.cw);put(p,U(z[1]),w.rw);}}assert(p==buf.data()+buf.size());}
Y decode(const unsigned char*&p,const Wire&w){Y pvec{};for(int j=0;j<w.slots;++j){P z{signed_get(p,w.cw),I(get(p,w.rw))};valid(w,z);if(j<w.d)pvec[j]=z;else assert(z==P{});}auto y=expand(w.d==16?0:1,pvec.data());for(auto z:y)valid(w,z);return y;}
struct Work{std::array<std::array<unsigned,NQ>,MW> mask{};std::array<std::array<P,NQ>,MW> answer{};};
std::vector<Work> work(const std::vector<Frame>&v,int n,int seed){U s=U(seed)+400*n;std::vector<Work>x(NF);for(int i=0;i<NF;++i)for(int j=0;j<MW;++j)for(int q=0;q<NQ;++q){unsigned m=1+step(s)%65535;x[i].mask[j][q]=m;for(int t=0;t<16;++t)if(m>>t&1)add(x[i].answer[j][q],v[i].y[t]);}return x;}
U answer_digest(P z,int i,int j,int q){return digest(z,i,j*NQ+q);}
void opts(int fd){int one=1;assert(setsockopt(fd,IPPROTO_TCP,TCP_NODELAY,&one,sizeof(one))==0);timeval to{5,0};assert(setsockopt(fd,SOL_SOCKET,SO_RCVTIMEO,&to,sizeof(to))==0);assert(setsockopt(fd,SOL_SOCKET,SO_SNDTIMEO,&to,sizeof(to))==0);}
void put8(int fd,U x){std::array<unsigned char,8>b{};auto*p=b.data();put(p,x,8);io(fd,b.data(),b.size(),true);}
U get8(int fd){std::array<unsigned char,8>b{};io(fd,b.data(),b.size(),false);const auto*p=b.data();return get(p,8);}
void ack_send(int fd,int off,int b,U h){std::array<unsigned char,AS>buf{};auto*p=buf.data();put(p,off,4);put(p,b,4);put(p,h,8);io(fd,buf.data(),buf.size(),true);}
U ack_read(int fd,int off,int b){std::array<unsigned char,AS>buf{};io(fd,buf.data(),buf.size(),false);const auto*p=buf.data();assert(get(p,4)==U(off)&&get(p,4)==U(b));return get(p,8);}
void worker(int fd,int j,const Wire&w,int b,bool audit,const std::vector<Frame>&v,const std::vector<Work>&x){Bytes buf(HS+b*w.record);put8(fd,j);I t=cpu();for(int off=0;off<NF;off+=b){io(fd,buf.data(),buf.size(),false);const auto*p=buf.data();check_header(p,w,off,b);U h=0;for(int k=0;k<b;++k){int i=off+k;auto y=decode(p,w);if(audit)assert(y==v[i].y);for(int q=0;q<NQ;++q){P z=query(y,x[i].mask[j][q]);if(audit)assert(z==x[i].answer[j][q]);h^=answer_digest(z,i,j,q);}}assert(p==buf.data()+buf.size());ack_send(fd,off,b,h);}put8(fd,cpu()-t);close(fd);_exit(0);}
struct TRes{I wall,parent,child,pace,bytes,acks,terms;U digest;};
TRes trial(int n,int a,int mode,int b,int fan,int rate,bool audit,const std::vector<Frame>&v,const std::vector<Work>&x,const std::vector<int>&cpus){Wire w=wire(n,a);int size=HS+b*w.record;Bytes buf(size);std::vector<Bytes> prepared;if(mode==0)for(int off=0;off<NF;off+=b){prepared.emplace_back(size);encode(prepared.back(),w,off,b,1,v,{});}std::vector<std::vector<U>> expect(fan,std::vector<U>(NF/b));for(int j=0;j<fan;++j)for(int i=0;i<NF;++i)for(int q=0;q<NQ;++q)expect[j][i/b]^=answer_digest(x[i].answer[j][q],i,j,q);
 int ls=socket(AF_INET,SOCK_STREAM,0);assert(ls>=0);sockaddr_in addr{};addr.sin_family=AF_INET;addr.sin_addr.s_addr=htonl(INADDR_LOOPBACK);assert(bind(ls,reinterpret_cast<sockaddr*>(&addr),sizeof(addr))==0);socklen_t al=sizeof(addr);assert(getsockname(ls,reinterpret_cast<sockaddr*>(&addr),&al)==0);assert(listen(ls,fan)==0);
 std::vector<pid_t> pids;for(int j=0;j<fan;++j){auto p=fork();assert(p>=0);if(!p){close(ls);pin(cpus[j+1]);int fd=socket(AF_INET,SOCK_STREAM,0);assert(fd>=0);opts(fd);assert(connect(fd,reinterpret_cast<sockaddr*>(&addr),sizeof(addr))==0);worker(fd,j,w,b,audit,v,x);}pids.push_back(p);}
 std::vector<int> fds(fan,-1);for(int j=0;j<fan;++j){int fd=accept(ls,nullptr,nullptr);assert(fd>=0);opts(fd);U id=get8(fd);assert(id<U(fan)&&fds[id]<0);fds[id]=fd;}close(ls);pin(cpus[0]);I t=cpu();auto begin=Clock::now();auto r=mode==2?rows(n,w.d==16?0:1):std::vector<Row>{};I terms=0;for(auto& row:r)terms+=row.size()*NF;U h=0;I pace=0;for(int off=0;off<NF;off+=b){if(mode!=0)encode(buf,w,off,b,mode,v,r);auto& msg=mode==0?prepared[off/b]:buf;for(int fd:fds){if(rate&&!audit){I ns=(I(msg.size())*1000000000+rate-1)/rate;pace+=ns;std::this_thread::sleep_for(std::chrono::nanoseconds(ns));}io(fd,msg.data(),msg.size(),true);}for(int j=0;j<fan;++j){U z=ack_read(fds[j],off,b);assert(z==expect[j][off/b]);h^=z;}}
 I elapsed=std::chrono::duration_cast<std::chrono::nanoseconds>(Clock::now()-begin).count(),parent=cpu()-t,children=0;for(int fd:fds){children+=get8(fd);close(fd);}for(auto p:pids){int st;assert(waitpid(p,&st,0)==p&&WIFEXITED(st)&&WEXITSTATUS(st)==0);}return {elapsed,parent,children,pace,I(size)*NF/b*fan,I(AS)*NF/b*fan,terms,h};}
void boundary_audit(){for(int n:{16,64})for(int a=0;a<5;++a){auto w=wire(n,a);for(I c:{-w.cb,I(-1),I(0),I(1),w.cb})for(I r:{I(0),I(1),w.rb}){Bytes b(w.cw+w.rw);auto*p=b.data();put(p,U(c),w.cw);put(p,U(r),w.rw);const auto*q=b.data();assert(signed_get(q,w.cw)==c&&get(q,w.rw)==U(r));}assert(w.cw==8||w.cb<(I(1)<<(8*w.cw-1)));assert(w.rw==8||U(w.rb)<(U(1)<<(8*w.rw)));}}
int main(int argc,char**argv){int reps=argc>1?std::stoi(argv[1]):3;bool audit=argc>2&&std::string(argv[2])=="audit";boundary_audit();cpu_set_t allowed;assert(sched_getaffinity(0,sizeof(allowed),&allowed)==0);std::vector<int>cpus;for(int i=0;i<CPU_SETSIZE;++i)if(CPU_ISSET(i,&allowed))cpus.push_back(i);assert(cpus.size()>=5);std::cerr<<"audit="<<audit<<" cpus=";for(int i=0;i<5;++i)std::cerr<<cpus[i]<<',';std::cerr<<'\n';std::cout<<"n,seed,batch,fan,rate,mode,arm,rep,wall_ns,parent_cpu_ns,child_cpu_ns,pace_ns,forward_bytes,ack_bytes,producer_terms,digest\n";
 for(int n:{16,64})for(int seed:{20261225,20261226}){auto v=fixture(n,seed);auto x=work(v,n,seed);for(int b:{16,64})for(int fan:{1,4})for(int rate:{0,2000000})for(int mode:{0,1,2})for(int rep=0;rep<reps;++rep){std::array<int,5>order={0,1,2,3,4};std::mt19937 rng(seed+n+b+1000*fan+rate+100000*mode+rep);std::shuffle(order.begin(),order.end(),rng);for(int a:order){auto t=trial(n,a,mode,b,fan,rate,audit,v,x,cpus);std::cout<<n<<','<<seed<<','<<b<<','<<fan<<','<<rate<<','<<mode_names[mode]<<','<<arm_names[a]<<','<<rep<<','<<t.wall<<','<<t.parent<<','<<t.child<<','<<t.pace<<','<<t.bytes<<','<<t.acks<<','<<t.terms<<','<<t.digest<<'\n';}}}
}

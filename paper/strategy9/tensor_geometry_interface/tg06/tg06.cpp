#include <algorithm>
#include <array>
#include <bit>
#include <cassert>
#include <cerrno>
#include <chrono>
#include <cstdint>
#include <cstring>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
#include <sched.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>
using I=int64_t; using U=uint64_t; using P=std::array<I,2>; using Y=std::array<P,16>;
using Row=std::vector<std::pair<int,int>>;
constexpr int F=1024;
constexpr int ids[12]={0,1,2,3,4,5,6,7,8,9,10,12};
constexpr int miss[4]={11,13,14,15};
constexpr int rel[4][12]={{-1,1,-1,1,0,0,0,0,1,-1,1,0},{0,0,1,-1,0,0,-1,1,-1,1,0,1},{-1,0,1,0,1,0,-1,0,-1,0,1,1},{-1,0,0,1,0,1,-1,0,0,-1,1,1}};
constexpr int V[16][12]={{0,0,0,0,1,0,0,0,0,0,1,0},{0,0,0,0,1,0,0,0,0,0,0,0},{0,0,0,0,0,0,1,0,1,1,0,0},{1,0,0,1,0,0,0,1,0,-1,1,1},{0,1,0,0,0,0,0,0,0,0,0,0},{0,0,0,0,0,1,0,-1,0,0,-1,0},{-1,-1,0,1,0,1,1,0,0,0,-1,0},{0,0,0,0,0,0,0,0,-1,0,0,0},{0,0,0,-1,-1,0,0,0,1,1,0,0},{1,0,1,0,-1,0,0,1,0,-1,0,1},{0,0,1,0,0,0,0,0,0,0,0,0},{0,0,0,0,0,0,-1,0,0,0,0,0},{-1,-1,-1,0,0,0,0,0,0,0,0,0},{0,0,0,-1,0,-1,0,0,-1,0,0,0},{0,1,0,0,0,-1,0,0,0,0,0,0},{0,0,-1,0,0,0,-1,-1,0,0,0,0}};
constexpr int E[12][12]={{0,0,0,0,-1,0,0,0,0,0,-1,-1},{0,0,0,0,1,0,0,0,0,0,0,0},{0,0,0,0,0,0,0,0,0,0,1,0},{-1,0,0,1,0,0,0,0,0,-1,1,0},{0,1,0,0,0,0,0,0,0,0,0,0},{1,0,-1,0,0,0,1,0,1,0,-1,-1},{1,-1,1,-1,0,0,0,0,-1,1,-1,0},{0,1,-1,0,0,-1,1,0,1,0,-1,-1},{0,0,0,0,0,0,0,-1,0,0,0,0},{-1,1,0,1,0,0,0,1,1,-1,1,0},{1,-1,0,0,0,0,0,0,0,0,0,0},{-1,1,1,1,1,1,-1,1,0,0,2,2}};
const char* names[]={"full16","basis12","basis12pad","signed12"};
int stride(int a){return a==0||a==2?16:12;}
void add(P& z,const P& x,int k=1){z[0]+=k*x[0];z[1]+=k*x[1];}
std::array<int,4> index(int n,int x,int y){return {x,n+y,2*n+(x+y)%n,3*n+(x-y+n)%n};}
Row tile(int n,int i){std::vector<int> d(4*n);int k=n/4;for(int x=i/4*k;x<(i/4+1)*k;++x)for(int y=i%4*k;y<(i%4+1)*k;++y)for(int j:index(n,x,y))++d[j];Row r;for(int j=0;j<4*n;++j)if(d[j])r.emplace_back(j,d[j]);return r;}
std::vector<Row> rows(int n,int a){std::vector<Row> r;if(a==0){for(int i=0;i<16;++i)r.push_back(tile(n,i));return r;}for(int i:ids)r.push_back(tile(n,i));if(a!=3)return r;std::vector<Row> out;for(int i=0;i<12;++i){std::vector<int>d(4*n);for(int j=0;j<12;++j)if(E[i][j])for(auto [k,v]:r[j])d[k]+=E[i][j]*v;Row q;for(int k=0;k<4*n;++k)if(d[k])q.emplace_back(k,d[k]);out.push_back(std::move(q));}return out;}
P dot(const Row&r,const std::vector<P>&c){P z{};for(auto [i,k]:r)add(z,c[i],k);return z;}
Y expand(int a,const P* p){Y y{};if(a==0){std::copy_n(p,16,y.begin());return y;}if(a==3){for(int i=0;i<16;++i)for(int j=0;j<12;++j)if(V[i][j])add(y[i],p[j],V[i][j]);return y;}for(int j=0;j<12;++j)y[ids[j]]=p[j];for(int i=0;i<4;++i)for(int j=0;j<12;++j)if(rel[i][j])add(y[miss[i]],p[j],rel[i][j]);return y;}
P query(const Y&y,unsigned s){P z{};for(;s;s&=s-1)add(z,y[std::countr_zero(s)]);return z;}
U mix(U x){x=(x^(x>>30))*0xbf58476d1ce4e5b9ULL;x=(x^(x>>27))*0x94d049bb133111ebULL;return x^(x>>31);}
U step(U& s){s+=0x9e3779b97f4a7c15ULL;return mix(s);}
U digest(P z,int f,int q){return mix(U(z[0])+U(f)*1315423911+q)^std::rotl(mix(U(z[1])+q),17);}
struct Frame{std::vector<P> c;Y y{};std::array<unsigned,32> mask{};std::array<P,32> answer{};};
std::vector<Frame> fixture(int n,int seed){U s=U(seed)+n*100,ms=U(seed)+n*200;std::vector<Frame> v(F);for(auto& f:v){for(int j=0;j<4*n;++j)f.c.push_back({I(step(s)%2000000001)-1000000000,I(step(s)%1000000)});for(int x=0;x<n;++x)for(int y=0;y<n;++y){int t=(x/(n/4))*4+y/(n/4);for(int j:index(n,x,y))add(f.y[t],f.c[j]);}for(int q=0;q<32;++q){f.mask[q]=1+step(ms)%65535;P z{};for(int t=0;t<16;++t)if(f.mask[q]>>t&1)add(z,f.y[t]);f.answer[q]=z;}}return v;}
void pack(int a,bool direct,const Frame&f,const std::vector<Row>&r,P* p){if(direct){for(int i=0;i<(int)r.size();++i)p[i]=dot(r[i],f.c);}else if(a==0)std::copy(f.y.begin(),f.y.end(),p);else if(a==3){for(int i=0;i<12;++i){p[i]={};for(int j=0;j<12;++j)if(E[i][j])add(p[i],f.y[ids[j]],E[i][j]);}}else for(int i=0;i<12;++i)p[i]=f.y[ids[i]];if(a==2)std::fill(p+12,p+16,P{});}
void io(int fd,void* data,size_t n,bool wr){char* p=static_cast<char*>(data);while(n){ssize_t z=wr?write(fd,p,n):read(fd,p,n);if(z<0&&errno==EINTR)continue;assert(z>0);p+=z;n-=z;}}
void pin(int cpu){cpu_set_t set;CPU_ZERO(&set);CPU_SET(cpu,&set);assert(sched_setaffinity(0,sizeof(set),&set)==0);}
I cpu(){timespec t;assert(clock_gettime(CLOCK_PROCESS_CPUTIME_ID,&t)==0);return I(t.tv_sec)*1000000000+t.tv_nsec;}
struct Result{I wall,parent,child;U digest;};
Result run(int n,const std::vector<Frame>&v,int a,bool direct,int batch,int nq,bool audit,int pc,int cc){int fd[2];assert(socketpair(AF_UNIX,SOCK_STREAM,0,fd)==0);int d=stride(a);std::vector<U> expect(F/batch);for(int i=0;i<F;++i)for(int q=0;q<nq;++q)expect[i/batch]^=digest(v[i].answer[q],i,q);pid_t pid=fork();assert(pid>=0);if(pid==0){close(fd[0]);pin(cc);std::vector<P> buf(batch*d);U ready=0;io(fd[1],&ready,8,true);I t=cpu();for(int off=0;off<F;off+=batch){io(fd[1],buf.data(),buf.size()*sizeof(P),false);U ack=0;for(int k=0;k<batch;++k){int i=off+k;auto y=expand(a,buf.data()+k*d);if(audit)assert(y==v[i].y);for(int q=0;q<nq;++q){P z=query(y,v[i].mask[q]);if(audit)assert(z==v[i].answer[q]);ack^=digest(z,i,q);}}io(fd[1],&ack,8,true);}I elapsed=cpu()-t;io(fd[1],&elapsed,8,true);close(fd[1]);_exit(0);}close(fd[1]);pin(pc);std::vector<P> buf(batch*d);U ready;io(fd[0],&ready,8,false);I t=cpu();auto begin=std::chrono::steady_clock::now();auto r=direct?rows(n,a):std::vector<Row>{};U h=0;for(int off=0;off<F;off+=batch){for(int k=0;k<batch;++k)pack(a,direct,v[off+k],r,buf.data()+k*d);io(fd[0],buf.data(),buf.size()*sizeof(P),true);U ack;io(fd[0],&ack,8,false);assert(ack==expect[off/batch]);h^=ack;}I w=std::chrono::duration_cast<std::chrono::nanoseconds>(std::chrono::steady_clock::now()-begin).count(),p=cpu()-t,c;io(fd[0],&c,8,false);close(fd[0]);int status;assert(waitpid(pid,&status,0)==pid&&WIFEXITED(status)&&WEXITSTATUS(status)==0);return {w,p,c,h};}
int main(int argc,char**argv){static_assert(sizeof(P)==16);int reps=argc>1?std::stoi(argv[1]):3;bool audit=argc>2&&std::string(argv[2])=="audit";cpu_set_t allowed;assert(sched_getaffinity(0,sizeof(allowed),&allowed)==0);std::vector<int> cpus;for(int i=0;i<CPU_SETSIZE;++i)if(CPU_ISSET(i,&allowed))cpus.push_back(i);assert(cpus.size()>=2);int pc=cpus[0],cc=cpus[1];std::cerr<<"producer_cpu="<<pc<<" consumer_cpu="<<cc<<"\n";std::cout<<"n,seed,batch,queries,direct,arm,rep,wall_ns,parent_cpu_ns,child_cpu_ns,forward_bytes,ack_bytes,digest\n";for(int n:{16,64})for(int seed:{20261223,20261224}){auto v=fixture(n,seed);for(int b:{1,32,256})for(int q:{1,32})for(int direct:{0,1})for(int rep=0;rep<reps;++rep){std::array<int,4> order={0,1,2,3};std::mt19937 rng(seed+n+b+1000*q+100000*direct+rep);std::shuffle(order.begin(),order.end(),rng);for(int a:order){auto r=run(n,v,a,direct,b,q,audit,pc,cc);std::cout<<n<<','<<seed<<','<<b<<','<<q<<','<<direct<<','<<names[a]<<','<<rep<<','<<r.wall<<','<<r.parent<<','<<r.child<<','<<F*stride(a)*sizeof(P)<<','<<F/b*8<<','<<r.digest<<'\n';}}} }

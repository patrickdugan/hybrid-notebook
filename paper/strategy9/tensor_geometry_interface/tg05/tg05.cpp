#include "basis.hpp"
#include <algorithm>
#include <array>
#include <bit>
#include <cassert>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using I=std::int64_t;
using Pair=std::array<I,2>;
using Row=std::vector<std::pair<int,int>>;
using Dense=std::vector<int>;
struct Q { unsigned mask; std::vector<int> pts; }; // mask=65536 for explicit points
struct Epoch { std::vector<Pair> c; std::vector<int> q; };
struct Case { int n; std::vector<Q> queries; std::vector<Epoch> epochs; };
constexpr unsigned NOVEL=65536;
const std::array<std::string,9> arms={"forward","lazy16","eager16","lazydual","eagerdual","tile12","tile13","tile14","tile15"};
const std::array<std::string,7> shapes={"stable","burst","churn","sparse","repeat","mixed","random"};
std::array<int,4> idx(int n,int p){int x=p%n,y=p/n;return{x,n+y,2*n+(x+y)%n,3*n+(x-y+n)%n};}
Dense tile(int n,int t){Dense a(4*n);int k=n/4;for(int x=t/4*k;x<(t/4+1)*k;++x)for(int y=t%4*k;y<(t%4+1)*k;++y)for(int j:idx(n,y*n+x))++a[j];return a;}
Dense novel(int n,const Q&q){Dense a(4*n);for(int p:q.pts)for(int j:idx(n,p))++a[j];return a;}
Row sparse(const Dense&a){Row r;for(int i=0;i<(int)a.size();++i)if(a[i])r.emplace_back(i,a[i]);return r;}
void axpy(Dense&a,const Row&r,int w){for(auto [i,v]:r)a[i]+=w*v;}
void add(Pair&z,const Pair&v,int w){z[0]+=w*v[0];z[1]+=w*v[1];}
struct Dict {int d=16;bool dual=false;std::array<int,16> ids{};std::array<unsigned,16> pos{},neg{};};
template<int D> void compile(Dict&d,const int (&v)[16][D],const int*ids){d.d=D;for(int j=0;j<D;++j){d.ids[j]=ids?ids[j]:j;for(int i=0;i<16;++i){assert(v[i][j]>=-1&&v[i][j]<=1);if(v[i][j]>0)d.pos[j]|=1u<<i;if(v[i][j]<0)d.neg[j]|=1u<<i;}}}
Dict dict(int a){Dict d;for(int j=0;j<16;++j){d.ids[j]=j;d.pos[j]=1u<<j;}if(a==3||a==4){d=Dict{};d.dual=true;compile(d,dual_v,nullptr);}else if(a>=5){d=Dict{};if(a==5)compile(d,dec12,ids12);if(a==6)compile(d,dec13,ids13);if(a==7)compile(d,dec14,ids14);if(a==8)compile(d,dec15,ids15);}return d;}
int weight(const Dict&d,unsigned s,int j){return std::popcount(s&d.pos[j])-std::popcount(s&d.neg[j]);}
Case roster(int n,int seed,int sh){Case t;t.n=n;std::mt19937_64 rng(seed+100*n+sh),crng(seed+200*n);std::vector<int> life;
 if(sh==0)life={64};else if(sh==1)life={1,2,5,16,40};else if(sh==2)life=std::vector<int>(64,1);else if(sh==3||sh==5)life=std::vector<int>(16,4);else life=std::vector<int>(4,16);
 std::vector<int> map(NOVEL,-1);auto put=[&](unsigned s){if(map[s]<0){map[s]=t.queries.size();t.queries.push_back({s,{}});}return map[s];};
 for(int l:life){Epoch e;for(int i=0;i<4*n;++i)e.c.push_back({I(crng()%2000000001)-1000000000,I(crng()%1000000)});
 for(int b=0;b<l;++b)for(int j=0;j<16;++j){if(sh==6||(sh==5&&j%4==0)||(sh==3&&j%2)){Q q{NOVEL,{}};if(sh==3)q.pts.push_back(rng()%(n*n));else for(int p=0;p<n*n;++p)if(rng()%4==0)q.pts.push_back(p);e.q.push_back(t.queries.size());t.queries.push_back(std::move(q));}else{unsigned s;if(sh==3)s=1u<<(rng()%16);else if(sh==4){constexpr unsigned m[]={0x3333,0xcccc,0x5555,0xaaaa};s=m[rng()%4];}else s=1+rng()%65535;e.q.push_back(put(s));}}
 t.epochs.push_back(std::move(e));}return t;}
std::vector<Pair> reference(const Case&t){std::vector<Pair> out;for(auto&e:t.epochs)for(int id:e.q){auto&q=t.queries[id];Pair z{};auto visit=[&](int p){for(int j:idx(t.n,p))add(z,e.c[j],1);};if(q.mask==NOVEL)for(int p:q.pts)visit(p);else for(int p=0;p<t.n*t.n;++p){int k=t.n/4,i=(p%t.n)/k*4+(p/t.n)/k;if(q.mask>>i&1)visit(p);}out.push_back(z);}return out;}
struct Stats{I builds=0,buildterms=0,serviceterms=0,nonunit=0,neg=0,weights=0,buildrows=0,planterms=0,peak=0,hits=0,memo=0,rowbytes=0;bool operator==(const Stats&)const=default;};
struct Result{I ns;Stats s;std::vector<Pair> out;};
Result run(const Case&t,int a){auto start=std::chrono::steady_clock::now();Result ret{};auto&s=ret.s;int n=t.n;{
 Dict d=dict(a);bool eager=a==2||a==4;std::array<Row,16> tile_rows,enc;std::array<bool,16> tr{},er{};std::vector<Row> plans(t.queries.size());std::vector<char> pr(t.queries.size()),seen(t.queries.size());std::vector<Pair> memo(t.queries.size()),cache(a?d.d:0);unsigned ready=0;ret.out.reserve(1024);
 auto gettile=[&](int i)->const Row&{if(!tr[i]){tile_rows[i]=sparse(tile(n,i));tr[i]=true;s.buildrows++;s.rowbytes+=tile_rows[i].capacity()*sizeof(Row::value_type);}return tile_rows[i];};
 auto getrow=[&](int j)->const Row&{if(!d.dual)return gettile(d.ids[j]);if(!er[j]){Dense v(4*n);for(int k=0;k<12;++k)if(dual_e[j][k])axpy(v,gettile(base_ids[k]),dual_e[j][k]);enc[j]=sparse(v);er[j]=true;s.buildrows++;s.rowbytes+=enc[j].capacity()*sizeof(Row::value_type);}return enc[j];};
 auto plan=[&](int id)->const Row&{if(!pr[id]){auto&q=t.queries[id];Dense v(4*n);if(q.mask==NOVEL)v=novel(n,q);else for(unsigned m=q.mask;m;m&=m-1)axpy(v,gettile(std::countr_zero(m)),1);plans[id]=sparse(v);pr[id]=1;s.planterms+=plans[id].size();s.rowbytes+=plans[id].capacity()*sizeof(Row::value_type);}return plans[id];};
 for(auto&e:t.epochs){std::fill(seen.begin(),seen.end(),0);ready=0;auto eval=[&](const Row&r){Pair z{};for(auto [i,w]:r)add(z,e.c[i],w);return z;};
 auto build=[&](int j){if(!(ready>>j&1)){auto&r=getrow(j);cache[j]=eval(r);ready|=1u<<j;s.builds++;s.buildterms+=r.size();s.peak=std::max(s.peak,I(std::popcount(ready)));}};
 for(int id:e.q){if(seen[id]){ret.out.push_back(memo[id]);s.memo++;continue;}auto&q=t.queries[id];Pair z{};
 if(a==0||q.mask==NOVEL){auto&r=plan(id);z=eval(r);s.serviceterms+=r.size();}else{if(eager&&ready==0)for(int j=0;j<d.d;++j)build(j);if(a==1||a==2){for(unsigned m=q.mask;m;m&=m-1){int j=std::countr_zero(m);build(j);add(z,cache[j],1);s.serviceterms++;}}else{for(int j=0;j<d.d;++j){int w=weight(d,q.mask,j);s.weights++;if(w){build(j);add(z,cache[j],w);s.serviceterms++;s.nonunit+=std::abs(w)>1;s.neg+=w<0;}}}s.hits++;}
 assert(z[1]>=0);memo[id]=z;seen[id]=1;ret.out.push_back(z);}}
 }ret.ns=std::chrono::duration_cast<std::chrono::nanoseconds>(std::chrono::steady_clock::now()-start).count();return ret;}
void audit(){I checks=0;for(int n:{16,32,64}){std::array<Dense,16> a;for(int i=0;i<16;++i)a[i]=tile(n,i);for(int arm:{3,5,6,7,8}){auto d=dict(arm);std::vector<Dense> rows;for(int j=0;j<d.d;++j){Dense v(4*n);if(d.dual){for(int k=0;k<12;++k)if(dual_e[j][k])axpy(v,sparse(a[base_ids[k]]),dual_e[j][k]);}else v=a[d.ids[j]];rows.push_back(v);}for(int i=0;i<16;++i)for(int k=0;k<4*n;++k){I x=0;for(int j=0;j<d.d;++j)x+=weight(d,1u<<i,j)*rows[j][k];assert(x==a[i][k]);++checks;}}}
 auto d=dict(3);I terms=0;for(unsigned m=0;m<NOVEL;++m)for(int j=0;j<12;++j){int w=0;for(int i=0;i<16;++i)if(m>>i&1)w+=dual_v[i][j];assert(w==weight(d,m,j));terms+=w!=0;++checks;}assert(terms==499712);std::cerr<<"matrix_and_decoder_checks="<<checks<<"\n";}
int main(int argc,char**argv){audit();int reps=argc>1?std::stoi(argv[1]):5;I checks=0;std::cout<<"n,seed,shape,arm,rep,ns,builds,buildterms,serviceterms,nonunit,neg,weights,buildrows,planterms,peak,hits,memo,rowbytes\n";
 for(int n:{16,32,64})for(int seed:{20261221,20261222})for(int sh=0;sh<7;++sh){auto t=roster(n,seed,sh);auto ref=reference(t);assert(ref.size()==1024);std::array<Stats,9> prior{};for(int rep=0;rep<reps;++rep){std::array<int,9> order={0,1,2,3,4,5,6,7,8};std::mt19937 rng(seed+100*n+sh*10+rep);std::shuffle(order.begin(),order.end(),rng);for(int a:order){auto r=run(t,a);assert(r.out==ref);checks+=2*ref.size();if(rep)assert(r.s==prior[a]);else prior[a]=r.s;auto&s=r.s;std::cout<<n<<','<<seed<<','<<shapes[sh]<<','<<arms[a]<<','<<rep<<','<<r.ns<<','<<s.builds<<','<<s.buildterms<<','<<s.serviceterms<<','<<s.nonunit<<','<<s.neg<<','<<s.weights<<','<<s.buildrows<<','<<s.planterms<<','<<s.peak<<','<<s.hits<<','<<s.memo<<','<<s.rowbytes<<'\n';}}}std::cerr<<"output_checks="<<checks<<"\n";}

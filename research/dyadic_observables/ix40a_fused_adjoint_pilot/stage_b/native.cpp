// IX-40a Stage B: generic finite integer functional, no oracle or recovery predicate.
#include <algorithm>
#include <chrono>
#include <cstdint>
#include <iostream>
#include <map>
#include <random>
#include <stdexcept>
#include <string>
#include <vector>
#include <array>
#include <limits>
using namespace std;
using I=int64_t; using Wide=__int128_t; using Vec=vector<I>; using Clock=chrono::steady_clock;
struct D{int m,a,b;Vec c;}; struct Q{int sign;vector<int> cells;};
struct Batch{int l;string shape,geom;vector<D>d;vector<Q>q;};
struct Chart{int n,axis;map<int,Vec> c;};
struct P{int x,y;};
void req(bool ok,const char*m){if(!ok)throw runtime_error(m);}
int inv(int a,int n){for(int u=1;u<n;u+=2)if((a*u&(n-1))==1)return u;throw runtime_error("inverse");}
I guard(const Batch&b){req(b.l>=2&&b.l<=512&&!(b.l&(b.l-1)),"grid");req(!b.d.empty()&&b.d.size()<=1600&&!b.q.empty()&&b.q.size()<=8,"caps");Wide B=0;size_t H=1;for(auto&d:b.d){req(d.m>=2&&d.m<=b.l&&!(d.m&(d.m-1))&&d.a>=0&&d.a<d.m&&d.b>=0&&d.b<d.m&&((d.a|d.b)&1)&&d.c.size()==size_t(d.m),"direction");Wide m=0;for(I v:d.c)m=max(m,v<0?-Wide(v):Wide(v));B+=m;}for(auto&q:b.q){req(q.sign==1||q.sign==-1,"sign");vector<char>seen(b.l*b.l);for(int i:q.cells){req(i>=0&&i<b.l*b.l&&!seen[i],"cell");seen[i]=1;}H=max(H,q.cells.size());}req(B*H<=numeric_limits<I>::max(),"overflow guard");return I(B);}
vector<Chart> charts(const Batch&b){map<pair<int,int>,map<int,Vec>>g;for(auto&d:b.d){int a=(d.a&1)?0:1,u=a?d.b:d.a,v=a?d.a:d.b,t=v*inv(u,d.m)&(d.m-1);auto&c=g[{d.m,a}][t];if(c.empty())c.resize(d.m);for(int r=0;r<d.m;r++)c[r]+=d.c[u*r&(d.m-1)];}vector<Chart> out;for(auto&[k,c]:g)out.push_back({k.first,k.second,move(c)});return out;}
Vec back(int n,const map<int,Vec>&c){Vec o(n*n);if(n<=4){for(int y=0;y<n;y++)for(int x=0;x<n;x++)for(auto&[t,w]:c)o[x+n*y]+=w[(x+t*y)&(n-1)];return o;}int h=n/2;for(int f=0;f<2;f++)for(int e=0;e<2;e++){map<int,Vec> child;for(auto&[t,w]:c){auto&v=child[t&(h-1)];if(v.empty())v.resize(h);for(int r=0;r<h;r++)v[r]+=w[(2*r+e+t*f)&(n-1)];}auto z=back(h,child);for(int y=0;y<h;y++)for(int x=0;x<h;x++)o[2*x+e+n*(2*y+f)]=z[x+h*y];}return o;}
// Independent forward parity projection; output laid out by slope then residue.
Vec project(int n,const vector<int>&t,const vector<P>&p){Vec o(size_t(n)*t.size());if(p.empty())return o;if(n<=4){for(size_t j=0;j<t.size();j++)for(auto z:p)o[j*n+((z.x+t[j]*z.y)&(n-1))]++;return o;}int h=n/2;vector<int>sub,idx(t.size()),seen(h,-1);for(size_t j=0;j<t.size();j++){int v=t[j]&(h-1);if(seen[v]<0){seen[v]=int(sub.size());sub.push_back(v);}idx[j]=seen[v];}array<vector<P>,4> child;for(auto z:p)child[(z.x&1)+2*(z.y&1)].push_back({z.x/2,z.y/2});for(int k=0;k<4;k++){if(child[k].empty())continue;auto z=project(h,sub,child[k]);for(size_t j=0;j<t.size();j++)for(int r=0;r<h;r++)o[j*n+((2*r+(k&1)+t[j]*(k/2))&(n-1))]+=z[size_t(idx[j])*h+r];}return o;}
Vec direct(const Batch&b){Vec out;for(auto&q:b.q){Wide z=0;for(auto&d:b.d){Vec h(d.m);for(int i:q.cells)h[(d.a*(i%b.l)+d.b*(i/b.l))&(d.m-1)]++;for(int r=0;r<d.m;r++)z+=Wide(h[r])*d.c[r];}out.push_back(I(z*q.sign));}return out;}
Vec forward(const Batch&b,const vector<Chart>&g){Vec out;for(auto&q:b.q){I z=0;for(auto&c:g){vector<P>p; p.reserve(q.cells.size());for(int i:q.cells){int x=i%b.l,y=i/b.l;if(c.axis)swap(x,y);p.push_back({x&(c.n-1),y&(c.n-1)});}vector<int>t;for(auto&[s,w]:c.c)t.push_back(s);auto h=project(c.n,t,p);size_t j=0;for(auto&[s,w]:c.c){for(int r=0;r<c.n;r++)z+=h[j*c.n+r]*w[r];j++;}}out.push_back(z*q.sign);}return out;}
Vec fused(const Batch&b,const vector<Chart>&g){vector<Vec> fields;for(auto&c:g)fields.push_back(back(c.n,c.c));Vec out;for(auto&q:b.q){I z=0;for(int i:q.cells){int x=i%b.l,y=i/b.l;for(size_t k=0;k<g.size();k++){auto&c=g[k];int X=c.axis?y:x,Y=c.axis?x:y;z+=fields[k][(X&(c.n-1))+c.n*(Y&(c.n-1))];}}out.push_back(z*q.sign);}return out;}
Vec run(const Batch&b,int arm){guard(b);if(arm==0)return direct(b);auto g=charts(b);return arm==1?forward(b,g):fused(b,g);}
void append(Batch&b,int n,int a,int v,mt19937&r){int u=1+2*int(r()%(n/2));D d{n,a*u&(n-1),v*u&(n-1),Vec(n)};for(auto&x:d.c)x=int(r()%65)-32;b.d.push_back(move(d));}
Batch fixture(int l,int shape,int geom,int horizon,unsigned seed){mt19937 r(seed);Batch b{l,array<string,4>{"full","few","cluster","mixed"}[shape],array<string,3>{"dense","rectangle","sparse"}[geom],{}, {}};auto full=[&](int n){for(int t=0;t<n;t++)append(b,n,1,t,r);for(int t=0;t<n;t+=2)append(b,n,t,1,r);};if(shape==0)full(l);if(shape==1){for(int t=0;t<8;t++)append(b,l,1,int(r()%l),r);}if(shape==2){for(int t=0;t<l;t+=4)append(b,l,1,t,r);}if(shape==3)for(int n=2;n<=l;n*=2)full(n);D dup=b.d.front();for(auto&v:dup.c)v=-v;b.d.push_back(move(dup));for(int j=0;j<horizon;j++){Q q{j%2?-1:1,{}};int x0=r()%l,y0=r()%l;vector<char>mask(l*l);if(geom==0){for(int i=0;i<l*l;i++)if(r()>>31)mask[i]=1;}if(geom==1){for(int y=0;y<l/2;y++)for(int x=0;x<l/2;x++)mask[((x+x0)&(l-1))+l*((y+y0)&(l-1))]=1;}if(geom==2){for(int k=0;k<l;){int i=r()%(l*l);if(!mask[i]){mask[i]=1;k++;}}}for(int i=0;i<l*l;i++)if(mask[i])q.cells.push_back(i);b.q.push_back(move(q));}return b;}
int main(){try{cout<<"L,shape,geometry,horizon,queries,direct_ns,forward_ns,fused_ns\n";int cases=0,queries=0;for(int l:{16,32,64,128,256,512})for(int s=0;s<4;s++)for(int g=0;g<3;g++){if(l==512&&(s!=0&&s!=1||g!=0))continue;int h=l>=256?2:array<int,4>{1,2,4,8}[(s+g+l/16)%4];auto b=fixture(l,s,g,h,402917+101*l+31*s+17*g);auto ref=run(b,0);array<array<I,3>,3> ns{};for(int rep=0;rep<3;rep++)for(int j=0;j<3;j++){int a=(rep+j)%3;auto t=Clock::now();auto z=run(b,a);ns[a][rep]=chrono::duration_cast<chrono::nanoseconds>(Clock::now()-t).count();req(z==ref,"center mismatch");}for(auto&v:ns)sort(v.begin(),v.end());cout<<l<<','<<b.shape<<','<<b.geom<<','<<h<<','<<h<<','<<ns[0][1]<<','<<ns[1][1]<<','<<ns[2][1]<<'\n';cout.flush();cases++;queries+=h;}cerr<<"cases="<<cases<<" queries="<<queries<<" timed_centers="<<queries*9<<'\n';}catch(const exception&e){cerr<<e.what()<<'\n';return 1;}}

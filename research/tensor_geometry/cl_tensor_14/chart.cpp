// CL-TENSOR-14: independent half-modulus chart enumeration (no full-modulus CF).
#include <algorithm>
#include <array>
#include <cstdint>
#include <iostream>
#include <numeric>
#include <stdexcept>
#include <string>
#include <vector>
#include <boost/multiprecision/cpp_int.hpp>
using L=int64_t; using I=__int128_t; using Big=boost::multiprecision::uint256_t;
struct V {L x,y;};
I pw(I a,int n){I z=1;while(n--)z*=a;return z;}
Big bp(Big a,int n){Big z=1;while(n--)z*=a;return z;}
void ck(bool x,const char* msg){if(!x)throw std::runtime_error(msg);}
I dot(V a,V b){return I(a.x)*b.x+I(a.y)*b.y;}
I det(V a,V b){return I(a.x)*b.y-I(a.y)*b.x;}
I floor_div(I a,I b){ck(b>0,"denominator");I n=a/b;return n-(a%b<0);}
I ceil_div(I a,I b){return -floor_div(-a,b);}
L mod(I x,L d){L y=L(x%d);return y<0?y+d:y;}
L inv(L a,L d){I x=1,y=0;L b=d;while(b){L k=a/b,c=a%b;a=b;b=c;I z=x-I(k)*y;x=y;y=z;}ck(a==1,"nonunit");return mod(x,d);}
std::array<V,2> reduce(L x,L d){
 V a{d,0},b{x,1};
 for(;;){if(dot(b,b)<dot(a,a))std::swap(a,b);I n=dot(a,a),p=dot(a,b);if(2*p>=-n&&2*p<=n)break;I h=floor_div(2*p+n,2*n);b={L(I(b.x)-h*a.x),L(I(b.y)-h*a.y)};}
 ck(det(a,b)==d||det(a,b)==-d,"lattice determinant");return {a,b};
}
struct Pair{L x,digit,r,s;};
struct Box{L al,ah,bl,bh;};
std::array<L,2> coord_range(I a,I b,const Box& box,L d){
 std::array<I,4> z={a*box.al+b*box.bl,a*box.al+b*box.bh,a*box.ah+b*box.bl,a*box.ah+b*box.bh};
 return {L(ceil_div(*std::min_element(z.begin(),z.end()),d)),L(floor_div(*std::max_element(z.begin(),z.end()),d))};
}
template<class F> L box_points(V a,V b,L d,const Box& box,F f){
 ck(det(a,b)==d,"basis orientation");
 auto ir=coord_range(b.y,-I(b.x),box,d),jr=coord_range(-I(a.y),a.x,box,d);
 L count=0;
 for(L i=ir[0];i<=ir[1];i++)for(L j=jr[0];j<=jr[1];j++){
  I x=I(a.x)*i+I(b.x)*j,y=I(a.y)*i+I(b.y)*j;
  if(x>=box.al&&x<=box.ah&&y>=box.bl&&y<=box.bh){f(L(x),L(y));count++;}
 }
 return count;
}
std::array<V,2> coeff_basis(L x,L d){
 auto v=reduce(mod(-I(x)*x,d),d);for(auto &a:v)std::swap(a.x,a.y);
 if(det(v[0],v[1])<0){v[1].x=-v[1].x;v[1].y=-v[1].y;}
 return v;
}
void test(){L cases=0;
 for(L d=2;d<=101;d++)for(L x=1;x<d;x++)if(std::gcd(x,d)==1){auto v=coeff_basis(x,d);for(Box box:{Box{1,7,1,13},Box{4,21,9,31},Box{1,1,1,1}}){std::vector<std::pair<L,L>> actual,expected;
  box_points(v[0],v[1],d,box,[&](L a,L b){actual.emplace_back(a,b);});std::sort(actual.begin(),actual.end());
  for(L a=box.al;a<=box.ah;a++)for(L b=box.bl;b<=box.bh;b++)if(mod(I(a)*x*x+b,d)==0)expected.emplace_back(a,b);
  ck(actual==expected,"box enumeration");cases++;
 }}
 std::cout<<cases<<"\n";
}
int main(int argc,char**argv){
 if(argc!=2)return 2;
 if(std::string(argv[1])=="--test"){test();return 0;}
 int k=std::stoi(argv[1]);if(k<16||k>26)return 2;L X=L(1)<<k;Big X5=bp(Big(X),5);
 L hi=1;while(bp(Big(4*hi),8)<=X5)hi*=2;
 std::vector<bool> isp(hi+1,true);isp[0]=isp[1]=false;for(L z=2;z*z<=hi;z++)if(isp[z])for(L i=z*z;i<=hi;i+=z)isp[i]=false;
 std::vector<L> ps,ts;for(L l=2;l<=hi;l++)if(isp[l]&&std::gcd(l,L(70))==1&&bp(Big(5*l),8)>=X5&&bp(Big(4*l),8)<=X5)ps.push_back(l);
 for(L t=1;pw(t,4)<=X;t++)if(4*pw(t,4)>=X&&25*pw(t,4)<=9*I(X))ts.push_back(t);
 L instances=0,charts=0,boxcount=0,candidates=0,matches=0;std::vector<std::array<L,6>> nested;
 for(L t:ts){
  L d=L(pw(t,3));I Q=pw(t,7),C=4*Q;L B=L((C-1)/(I(ps.front())*ps.front()));L amin=(X+B-1)/B;
  std::vector<L> primes,invs;for(L r:ps)if(std::gcd(r,t)==1){primes.push_back(r);invs.push_back(inv(r%d,d));}
  std::vector<L> ai(B+1,-1);for(L a=amin;a<=B;a++)if(std::gcd(a,t)==1)ai[a]=inv(a%d,d);
  std::vector<Box> boxes;for(L al=amin;al<=B;){L ah=std::min(B,2*al-1),bl=std::max(amin,(X+ah-1)/ah),bh=std::min(B,(2*X-1)/al);if(bl<=bh)boxes.push_back({al,ah,bl,bh});al=ah+1;}
  std::vector<Pair> pairs;for(size_t i=0;i<primes.size();i++)for(size_t j=i+1;j<primes.size();j++){
   L r=primes[i],s=primes[j],x=mod(I(r)*invs[j],d);I u=I(r)-I(x)*s;ck(u%d==0,"lower slope");
   L digit=mod(-2*I(x)*(u/d)*invs[j],d);pairs.push_back({x,digit,r,s});
  }
  instances+=L(pairs.size());std::sort(pairs.begin(),pairs.end(),[](Pair a,Pair b){return a.x<b.x||(a.x==b.x&&a.digit<b.digit);});
  for(size_t i=0;i<pairs.size();){size_t j=i+1;L x=pairs[i].x;while(j<pairs.size()&&pairs[j].x==x)j++;charts++;auto v=coeff_basis(x,d);
   for(const auto &box:boxes){boxcount+=box_points(v[0],v[1],d,box,[&](L a,L b){
    if(ai[a]<0||std::gcd(b,t)!=1||I(a)*b<X||I(a)*b>=2*I(X))return;
    candidates++;I z=I(b)+I(a)*x*x;ck(z%d==0,"coefficient lower lattice");L digit=mod((z/d)*ai[a],d);
    auto lo=std::lower_bound(pairs.begin()+i,pairs.begin()+j,digit,[](const Pair&p,L w){return p.digit<w;});
    for(auto it=lo;it!=pairs.begin()+j&&it->digit==digit;it++){
     matches++;L aa=a,bb=b,r=it->r,s=it->s;I n=I(aa)*r*r,m=I(bb)*s*s,S=n+m;ck(S%(I(d)*d)==0,"chart digit mismatch");
     if(n>=C||m>=C||S<=3*Q||S>=5*Q)continue;
     if(n>m){std::swap(aa,bb);std::swap(r,s);}nested.push_back({t,aa,bb,r,s,L(S/(I(d)*d))});
    }
   });}
   i=j;
  }
 }
 std::sort(nested.begin(),nested.end());ck(std::adjacent_find(nested.begin(),nested.end())==nested.end(),"duplicate witness");
 std::cout<<"{\"X\":"<<X<<",\"instances\":"<<instances<<",\"charts\":"<<charts<<",\"box_points\":"<<boxcount<<",\"eligible_coefficients\":"<<candidates<<",\"digit_matches\":"<<matches<<",\"lower_witnesses\":[";
 for(size_t i=0;i<nested.size();i++){if(i)std::cout<<",";std::cout<<"[";for(int j=0;j<6;j++){if(j)std::cout<<",";std::cout<<nested[i][j];}std::cout<<"]";}std::cout<<"]}\n";
}

// CL-TENSOR-13: direct rational reconstruction of primitive cofactor ratios.
// C++17; Boost used only for exact band cutoffs.
#include <algorithm>
#include <array>
#include <cstdint>
#include <iostream>
#include <numeric>
#include <stdexcept>
#include <string>
#include <vector>
#include <boost/multiprecision/cpp_int.hpp>
using I=__int128_t; using L=int64_t; using Big=boost::multiprecision::uint256_t;
I pw(I a,int n){I z=1;while(n--)z*=a;return z;}
Big bp(Big a,int n){Big z=1;while(n--)z*=a;return z;}
void ck(bool x,const char* msg){if(!x)throw std::runtime_error(msg);}
L inv(L a,L q){I x=1,y=0;L b=q;while(b){L k=a/b,c=a%b;a=b;b=c;I z=x-I(k)*y;x=y;y=z;}ck(a==1,"nonunit");x%=q;if(x<0)x+=q;return L(x);}
L mul(L a,L b,L q){return L(I(a)*b%q);}
L sqrtfloor(I n){L lo=0,hi=1;while(I(hi)*hi<=n)hi*=2;while(hi-lo>1){L m=lo+(hi-lo)/2;if(I(m)*m<=n)lo=m;else hi=m;}return lo;}
// Return positive primitive (a,b) with b/a=z mod q; a,b<=B; a*b<=P.
// With 2P<q, Legendre's criterion places every candidate among convergents.
template<class F> void recover(L z,L q,L B,L P,F f){
 if(2*I(P)>=q){ // Explicit fallback outside the continued-fraction hypothesis.
   for(L a=1;a<=B;a++)if(std::gcd(a,q)==1){L b=mul(a,z,q);if(b>0&&b<=B&&I(a)*b<=P&&std::gcd(a,b)==1)f(a,b,L(0));}
   return;
 }
 L oldr=q,r=z,olda=0,a=1;
 while(r&&I(a)<=B&&I(a)>=-I(B)){
   if(a>0&&r<=B&&I(a)*r<=P&&std::gcd(a,r)==1&&std::gcd(a,q)==1){
     // oldr/r is the next partial quotient, exactly (including a terminal convergent).
     f(a,r,oldr/r);
   }
   L k=oldr/r,newr=oldr%r;I newa=I(olda)-I(k)*a;oldr=r;r=newr;olda=a;
   if(newa>B||newa<-I(B))break;
   a=L(newa);
 }
}
void test(){L cases=0;for(L q=3;q<=150;q++)for(L z=1;z<q;z++)if(std::gcd(z,q)==1){for(L B:{L(2),L(5),L(12)})for(L P:{L(2),L(7),L(25)}){if(B>=q)continue;std::vector<std::pair<L,L>> a,b;for(L i=1;i<=B;i++)if(std::gcd(i,q)==1){L j=mul(i,z,q);if(j&&j<=B&&I(i)*j<=P&&std::gcd(i,j)==1)a.emplace_back(i,j);}recover(z,q,B,P,[&](L i,L j,L digit){if(2*I(P)<q){ck(digit>=q/(i*j)-2,"large partial quotient");}b.emplace_back(i,j);});std::sort(b.begin(),b.end());ck(a==b,"rational reconstruction mismatch");cases++;}}
std::cout<<cases<<"\n";}
int main(int argc,char**argv){
 if(argc!=2)return 2;
 if(std::string(argv[1])=="--test"){test();return 0;}
 int k=std::stoi(argv[1]);if(k<16||k>32)return 2;L X=L(1)<<k;Big X5=bp(Big(X),5);
 L hi=1;while(bp(Big(4*hi),8)<=X5)hi*=2;
 std::vector<bool> isp(hi+1,true);isp[0]=isp[1]=false;for(L z=2;z*z<=hi;z++)if(isp[z])for(L i=z*z;i<=hi;i+=z)isp[i]=false;
 std::vector<L> ps,ts;for(L l=2;l<=hi;l++)if(isp[l]&&std::gcd(l,L(70))==1&&bp(Big(5*l),8)>=X5&&bp(Big(4*l),8)<=X5)ps.push_back(l);
 for(L t=1;pw(t,4)<=X;t++)if(4*pw(t,4)>=X&&25*pw(t,4)<=9*I(X))ts.push_back(t);
 L instances=0,N5=0,N6=0,N7=0,primitive=0,accepted_primitive=0,multi=0,fallback_instances=0;
 std::vector<std::array<L,6>> nested;std::vector<std::array<L,5>> full;
 std::cout<<"{\"X\":"<<X<<",\"prime_count\":"<<ps.size()<<",\"rows\":[";
 bool first=true;
 for(L t:ts){L q=L(pw(t,5));I Q=pw(t,7),C=4*Q;L B=L((C-1)/(I(ps.front())*ps.front()));ck(B<q,"cofactor range exceeds modulus");L P=2*X-1;
  std::vector<L> primes,rsq,invsq;for(L r:ps)if(std::gcd(r,t)==1){primes.push_back(r);L v=mul(r,r,q);rsq.push_back(v);invsq.push_back(inv(v,q));}
  L n5=0,n6=0,n7=0,pr=0,hit=0,mp=0,checks=0,large_digits=0;std::vector<L> hist(2*t*t-1,0);
  for(size_t i=0;i<primes.size();i++)for(size_t j=i+1;j<primes.size();j++){
   L r=primes[i],s=primes[j],r2=r*r,s2=s*s;L z=q-mul(rsq[i],invsq[j],q);checks++;L count=0;
   recover(z,q,B,P,[&](L a,L b,L digit){count++;pr++;if(digit>0)large_digits++;
    I base=I(a)*r2+I(b)*s2;ck(base%q==0,"wrong reconstructed ratio");L carry=L(base/q);L product=a*b;
    L low=std::max({L(1),sqrtfloor((X-1)/product)+1,(3*t*t)/carry+1});
    L high=std::min({sqrtfloor((2*I(X)-1)/product),(5*t*t-1)/carry,L((C-1)/(I(a)*r2)),L((C-1)/(I(b)*s2))});
    bool any=false;
    for(L h=low;h<=high;h++)if(std::gcd(h,t)==1){any=true;L aa=h*a,bb=h*b,rr=r,ss=s,k5=h*carry;if(I(aa)*r2>I(bb)*s2){std::swap(aa,bb);std::swap(rr,ss);}ck(I(aa)*bb>=X&&I(aa)*bb<2*I(X)&&3*t*t<k5&&k5<5*t*t,"scale interval");n5++;hist[k5-3*t*t-1]++;if(k5%t==0){n6++;nested.push_back({t,aa,bb,rr,ss,k5/t});}if(k5==4*t*t){n7++;full.push_back({t,aa,bb,rr,ss});}}
    if(any)hit++;
   });if(count>1)mp++;
  }
  instances+=checks;N5+=n5;N6+=n6;N7+=n7;primitive+=pr;accepted_primitive+=hit;multi+=mp;if(2*I(P)>=q)fallback_instances+=checks;
  if(!first){std::cout<<",";}first=false;std::cout<<"{\"t\":"<<t<<",\"N5\":"<<n5<<",\"N6\":"<<n6<<",\"N7\":"<<n7<<",\"primitive_candidates\":"<<pr<<",\"accepted_primitive\":"<<hit<<",\"multi_candidates\":"<<mp<<",\"cf_candidates\":"<<large_digits<<",\"nonzero_carries\":[";bool f=true;for(size_t a=0;a<hist.size();a++)if(hist[a]){if(!f)std::cout<<",";f=false;std::cout<<"["<<3*t*t+1+a<<","<<hist[a]<<"]";}std::cout<<"]}";
 }
 std::sort(nested.begin(),nested.end());std::sort(full.begin(),full.end());
 std::cout<<"],\"instances\":"<<instances<<",\"N5\":"<<N5<<",\"N6\":"<<N6<<",\"N7\":"<<N7<<",\"primitive_candidates\":"<<primitive<<",\"accepted_primitive\":"<<accepted_primitive<<",\"multi_candidates\":"<<multi<<",\"fallback_instances\":"<<fallback_instances<<",\"full_witnesses\":[";
 for(size_t i=0;i<full.size();i++){if(i)std::cout<<",";std::cout<<"[";for(int j=0;j<5;j++){if(j)std::cout<<",";std::cout<<full[i][j];}std::cout<<"]";}std::cout<<"],\"lower_witnesses\":[";
 for(size_t i=0;i<nested.size();i++){if(i)std::cout<<",";std::cout<<"[";for(int j=0;j<6;j++){if(j)std::cout<<",";std::cout<<nested[i][j];}std::cout<<"]";}std::cout<<"]}\n";
}

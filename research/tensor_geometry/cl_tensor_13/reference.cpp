// CL-TENSOR-12 carry enumerator with CL-13 optional single-t filter and cutoff 32.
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
// Sum_{0<=i<n} floor((a*i+b)/m) for nonnegative arguments, m>0.
I fs(L n,L m,L a,L b){I z=0;while(n){if(a>=m){z+=I(n)*(n-1)*(a/m)/2;a%=m;}if(b>=m){z+=I(n)*(b/m);b%=m;}I y=I(a)*n+b;if(y<m)break;n=L(y/m);b=L(y%m);std::swap(m,a);}return z;}
// Count k in [lo,hi) with a*k mod m < c.
L lt(L lo,L hi,L m,L a,L c){L n=hi-lo;if(n<=0||c<=0)return 0;if(c>=m)return n;L b=L(I(a)*lo%m);return n-L(fs(n,m,a,b+m-c)-fs(n,m,a,b));}
template<class F> void visit(L lo,L hi,L m,L a,L c,L count,F& f){if(!count)return;if(hi-lo<=8||count==hi-lo){for(L k=lo;k<hi;k++){L x=L(I(a)*k%m);if(x<c)f(k,x);}return;}L mid=lo+(hi-lo)/2,n=lt(lo,mid,m,a,c);visit(lo,mid,m,a,c,n,f);visit(mid,hi,m,a,c,count-n,f);}
void test(){L cases=0;for(L m=2;m<=37;m++)for(L a=0;a<m;a++)for(L c:{L(0),L(1),m/2,m-1,m})for(L lo:{L(0),L(3),m+1})for(L n:{L(1),L(9),2*m+3}){L hi=lo+n;std::vector<std::pair<L,L>> expect,got;for(L k=lo;k<hi;k++)if((a*k)%m<c)expect.push_back({k,a*k%m});L count=lt(lo,hi,m,a,c);auto f=[&](L k,L x){got.push_back({k,x});};visit(lo,hi,m,a,c,count,f);ck(count==L(expect.size())&&got==expect,"floor-sum enumeration");cases++;}std::cout<<cases<<"\n";}
int main(int argc,char**argv){
 if(argc!=2&&argc!=3)return 2;
 if(std::string(argv[1])=="--test"){test();return 0;}
 int k=std::stoi(argv[1]);if(k<16||k>32)return 2;L X=L(1)<<k;Big X5=bp(Big(X),5);
 L hi=1;while(bp(Big(4*hi),8)<=X5)hi*=2;
 std::vector<bool> isp(hi+1,true);isp[0]=isp[1]=false;for(L z=2;z*z<=hi;z++)if(isp[z])for(L i=z*z;i<=hi;i+=z)isp[i]=false;
 std::vector<L> ps,ts;for(L l=2;l<=hi;l++)if(isp[l]&&std::gcd(l,L(70))==1&&bp(Big(5*l),8)>=X5&&bp(Big(4*l),8)<=X5)ps.push_back(l);
 for(L t=1;pw(t,4)<=X;t++)if(4*pw(t,4)>=X&&25*pw(t,4)<=9*I(X))if(argc==2||t==std::stoll(argv[2]))ts.push_back(t);
 std::vector<std::vector<L>> hist;for(L t:ts)hist.emplace_back(2*t*t-1,0);
 L instances=0,ap_hits=0,brute_calls=0,brute_digits=0;std::vector<std::array<L,5>> full;std::vector<std::array<L,6>> lower_records;
 for(size_t i=0;i<ps.size();i++)for(size_t j=i+1;j<ps.size();j++){
  L r=ps[i],s=ps[j],r2=r*r,s2=s*s,ri=inv(r2%s2,s2),si=inv(s2%r2,r2);
  for(size_t zt=0;zt<ts.size();zt++){
   L t=ts[zt];if(std::gcd(t,r*s)!=1)continue;instances++;I d=pw(t,5),Q=d*t*t,C=4*Q;ck(I(r2)*s2>C,"one cofactor representative condition");
   for(int z=0;z<2;z++){
    L rr=z?s:r,ss=z?r:s,rr2=rr*rr,ss2=ss*ss,ii=z?si:ri;
    L coef=L(d*ii%ss2),upper=L((C-1)/rr2)+1,lo=3*t*t+1,end=5*t*t;ck(upper<=ss2,"cofactor upper bound");
    L count=lt(lo,end,ss2,coef,upper);ap_hits+=count;
    std::vector<std::pair<L,L>> check;
    auto f=[&](L carry,L alpha){
     if(k<=20)check.push_back({carry,alpha});
     if(alpha==0||std::gcd(alpha,t)!=1)return;
     I left=I(alpha)*rr2,rem=I(carry)*d-left;if(rem<=0||rem>=C||left>rem)return;
     ck(rem%ss2==0,"integral cofactor");L beta=L(rem/ss2);
     if(std::gcd(beta,t)!=1||I(alpha)*beta<X||I(alpha)*beta>=2*I(X))return;
     hist[zt][carry-lo]++;if(carry%t==0)lower_records.push_back({t,alpha,beta,rr,ss,carry/t});
     if(carry==4*t*t)full.push_back({t,alpha,beta,rr,ss});
    };
    visit(lo,end,ss2,coef,upper,count,f);
    if(k<=20){std::vector<std::pair<L,L>> expected;L alpha=L(I(coef)*lo%ss2);for(L c=lo;c<end;c++){if(alpha<upper)expected.push_back({c,alpha});alpha+=coef;if(alpha>=ss2)alpha-=ss2;}ck(expected==check,"independent recurrence mismatch");brute_calls++;brute_digits+=end-lo;}
   }
  }
 }
 std::sort(full.begin(),full.end());std::sort(lower_records.begin(),lower_records.end());
 std::cout<<"{\"X\":"<<X<<",\"instances\":"<<instances<<",\"prime_count\":"<<ps.size()<<",\"ap_hits\":"<<ap_hits<<",\"brute_calls\":"<<brute_calls<<",\"brute_digits\":"<<brute_digits<<",\"rows\":[";
 for(size_t i=0;i<ts.size();i++){if(i)std::cout<<",";L t=ts[i];std::cout<<"{\"t\":"<<t<<",\"lower\":"<<std::accumulate(hist[i].begin(),hist[i].end(),L(0))<<",\"full\":"<<hist[i][t*t-1]<<",\"nonzero_carries\":[";bool first=true;for(size_t j=0;j<hist[i].size();j++)if(hist[i][j]){if(!first)std::cout<<",";first=false;std::cout<<"["<<3*t*t+1+j<<","<<hist[i][j]<<"]";}std::cout<<"]}";}
 std::cout<<"],\"full_witnesses\":[";for(size_t i=0;i<full.size();i++){if(i)std::cout<<",";std::cout<<"[";for(int j=0;j<5;j++){if(j)std::cout<<",";std::cout<<full[i][j];}std::cout<<"]";}std::cout<<"],\"lower_witnesses\":[";for(size_t i=0;i<lower_records.size();i++){if(i)std::cout<<",";std::cout<<"[";for(int j=0;j<6;j++){if(j)std::cout<<",";std::cout<<lower_records[i][j];}std::cout<<"]";}std::cout<<"]}\n";
}

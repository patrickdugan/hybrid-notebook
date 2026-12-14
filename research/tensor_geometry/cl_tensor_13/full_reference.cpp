// CL-TENSOR-09. Exact balanced-prime norm-fiber enumeration. C++17/GCC.
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <numeric>
#include <stdexcept>
#include <vector>
#include <string>
#include <array>
#include <boost/multiprecision/cpp_int.hpp>
using I=__int128_t; using L=int64_t; using Big=boost::multiprecision::uint256_t;
I pw(I a,int n){I z=1;for(int i=0;i<n;i++)z*=a;return z;}
Big bp(Big a,int n){Big z=1;for(int i=0;i<n;i++)z*=a;return z;}
void ck(bool x,const char* msg){if(!x)throw std::runtime_error(msg);}
L inv(L a,L q){I x=1,y=0;L b=q;while(b){L k=a/b,c=a%b;a=b;b=c;I z=x-I(k)*y;x=y;y=z;}ck(a==1,"nonunit");x%=q;if(x<0)x+=q;return L(x);}
int main(int argc,char**argv){
    if(argc!=2)return 2;
    int k=std::stoi(argv[1]);
    if(k<16||k>32)return 2;
    L X=L(1)<<k;Big X5=bp(Big(X),5);
    L lo=2,hi=1;while(bp(Big(4*hi),8)<=X5)hi*=2; // first failing upper bracket
    std::vector<bool> isprime(hi+1,true);isprime[0]=isprime[1]=false;
    for(L z=2;z*z<=hi;z++)if(isprime[z])for(L i=z*z;i<=hi;i+=z)isprime[i]=false;
    std::vector<L> ps,ts;
    for(L l=lo;l<=hi;l++)if(isprime[l]&&std::gcd(l,L(70))==1&&bp(Big(5*l),8)>=X5&&bp(Big(4*l),8)<=X5)ps.push_back(l);
    for(L t=1;pw(t,4)<=X;t++)if(4*pw(t,4)>=X&&25*pw(t,4)<=9*I(X))ts.push_back(t);
    L instances=0;std::vector<std::array<L,5>> records; // t,alpha,beta,r,s
    for(size_t i=0;i<ps.size();i++)for(size_t j=i+1;j<ps.size();j++){
        L r=ps[i],s=ps[j],r2=r*r,s2=s*s,ri=inv(r2%s2,s2),si=inv(s2%r2,r2);
        I q=I(r2)*s2, root=1+I(r2)*((s2-2*I(ri)%s2)%s2);
        ck(root%r2==1&&root%s2==s2-1,"CRT root");
        for(L t:ts){if(std::gcd(t,r*s)!=1)continue;instances++;I N=2*pw(t,7),C=2*N;ck(q>C,"not opposite-only");ck(Big(N)*Big(q)<(Big(1)<<127),"CRT multiplication bound");
            std::vector<I> a,b;
            for(I w:{N*root%q,q-(N*root%q)})if(w>=0&&w<N&&X*q<=N*N-w*w&&N*N-w*w<2*I(X)*q)a.push_back(w);
            for(int z=0;z<2;z++){
                L rr=z?s:r,ss=z?r:s,rr2=rr*rr,ss2=ss*ss,ii=z?si:ri;
                I alpha=C*ii%ss2,rem=C-alpha*rr2;
                if(alpha==0||rem<=0)continue;
                ck(rem%ss2==0,"cofactor lift");I beta=rem/ss2;
                if(alpha*beta<X||alpha*beta>=2*I(X)||alpha*rr2>beta*ss2)continue;
                I w=N-alpha*rr2;ck(w>=0&&w<N,"orientation");ck(N*N-w*w==alpha*beta*q,"norm equation");b.push_back(w);
                records.push_back({t,L(alpha),L(beta),rr,ss});
            }
            std::sort(a.begin(),a.end());std::sort(b.begin(),b.end());ck(a==b,"independent CRT disagreement");
        }
    }
    std::sort(records.begin(),records.end());
    std::cout<<"{\"X\":"<<X<<",\"t_count\":"<<ts.size()<<",\"prime_count\":"<<ps.size()<<",\"instances\":"<<instances<<",\"raw\":"<<records.size()<<",\"witnesses\":[";
    for(size_t i=0;i<records.size();i++){if(i)std::cout<<",";std::cout<<"[";for(int j=0;j<5;j++){if(j)std::cout<<",";std::cout<<records[i][j];}std::cout<<"]";}
    std::cout<<"]}\n";
}

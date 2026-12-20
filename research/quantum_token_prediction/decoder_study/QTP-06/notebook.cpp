// Sparse integer keys. A leading one and seven bits per symbol distinguish lengths.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;
struct Entry {int symbol,count,next;};
struct Context {int total=0, types=0, head=-1;};
int main(int argc,char **argv) {
 if (argc!=4 && argc!=5) return 2;
 ifstream is(argv[1],ios::binary);
 vector<unsigned char> a((istreambuf_iterator<char>(is)),{});
 int n=a.size(), v=stoi(argv[2]), cut=n*6/10;
 if(!n||v>128||*max_element(a.begin(),a.end())>=v) return 3;
 unordered_map<uint64_t,Context> counts;
 vector<Entry> edges;
 auto key=[&](int i,int k){uint64_t b=1; for(int j=i-k;j<i;j++) b=(b<<7)+a[j]; return b;};
 for(int i=12;i<cut;i++) for(int k=0;k<=8;k++){
   auto &p=counts[key(i,k)]; ++p.total;
   int j=p.head;
   while(j!=-1 && edges[j].symbol!=a[i]) j=edges[j].next;
   if(j==-1){++p.types;edges.push_back({a[i],1,p.head});p.head=edges.size()-1;}
   else ++edges[j].count;
 }
 cerr<<counts.size()<<" contexts, "<<edges.size()<<" edges\n";
 if(argc==4){
   // Optional immutable sparse index. Write keys, row offsets and packed edges.
   vector<uint64_t> keys;
   for(auto &item:counts) keys.push_back(item.first);
   sort(keys.begin(),keys.end());
   vector<uint32_t> offsets{0}, packed;
   for(auto k:keys){
      for(int j=counts.at(k).head;j!=-1;j=edges[j].next){
          if(edges[j].count>=(1<<25)) return 5;
          packed.push_back((uint32_t(edges[j].count)<<7)|uint32_t(edges[j].symbol));
      }
      offsets.push_back(packed.size());
   }
   ofstream file(argv[3],ios::binary);
   uint64_t header[]={keys.size(),packed.size()};
   file.write((char*)header,sizeof(header));
   file.write((char*)keys.data(),keys.size()*sizeof(uint64_t));
   file.write((char*)offsets.data(),offsets.size()*sizeof(uint32_t));
   file.write((char*)packed.data(),packed.size()*sizeof(uint32_t));
   return file.good()?0:6;
 }
 ofstream os(argv[3],ios::binary), stats(argv[4],ios::binary);
 vector<double> q(v);
 vector<float> result(v);
 for(auto [start,end]:vector<pair<int,int>>{{cut,n*8/10},{n*8/10,n*9/10},{n*9/10,n}}){
  for(int i=start+12;i<end;i++){
    int record[3]={};
    for(int k=0;k<=8;k++){
      auto it=counts.find(key(i,k));
      if(it==counts.end()) break;
      auto &p=it->second;
      double d=p.total+(k?p.types:0.5*v);
      for(double& z:q) z=k?z*p.types/d:0.5/d;
      for(int j=p.head;j!=-1;j=edges[j].next) q[edges[j].symbol]+=edges[j].count/d;
      record[0]=k; record[1]=p.total;record[2]=p.types;
    }
    copy(q.begin(),q.end(),result.begin());
    os.write((char*)result.data(),sizeof(float)*v);
    stats.write((char*)record,sizeof(record));
  }
 }
 return os.good()&&stats.good()?0:4;
}

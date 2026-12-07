// IX-44: online admission for generic finite signed grid observables only.
#include "../ix42_persistent_fusion/ix44_adapter.inc"
#include <optional>

using Ns=int64_t;
struct Admission {
 string arm;
 Ns quote,spent=0;
 int age=0;
 explicit Admission(string a,Ns q):arm(move(a)),quote(q){
  need(arm=="reference"||arm=="batch"||arm=="eager"||arm=="hit"||
       arm=="repeat2"||arm=="rent"||arm=="rent_only","arm");
  need(isRent()?(quote>0&&quote<=10000000000LL):quote==0,"quote domain");
 }
 bool isRent()const{return arm=="rent"||arm=="rent_only";}
 void observe(bool changed){if(changed){spent=0;age=0;}age++;}
 bool buy(bool eligible)const{
  if(arm=="eager")return true;
  if(arm=="hit")return eligible;
  if(arm=="repeat2")return eligible||age>=2;
  if(arm=="rent")return eligible||spent>=quote;
  if(arm=="rent_only")return spent>=quote;
  return false;
 }
 void pay(Ns ns){
  need(ns>0,"fallback timer");
  if(isRent())spent+=min(quote-spent,ns); // exact saturation; cannot overflow
 }
};
void admissionControls(){
 Admission a("rent",100),b("rent_only",100),c("repeat2",0);
 a.observe(true);b.observe(true);c.observe(true);
 need(a.buy(true)&&!b.buy(true)&&!c.buy(false),"first epoch");
 a.pay(40);b.pay(40);a.observe(false);b.observe(false);c.observe(false);
 need(!a.buy(false)&&!b.buy(false)&&c.buy(false),"second epoch");
 a.pay(60);b.pay(61);need(a.buy(false)&&b.buy(false)&&b.spent==100,"threshold and saturation");
 a.observe(true);b.observe(true);c.observe(true);
 need(a.spent==0&&b.spent==0&&c.age==1&&!a.buy(false)&&!b.buy(false)&&!c.buy(false),"reset");
 cout<<"admission_controls=4 passed\n";
}
void makeQuote(int L,const string&shape,int seed){
 need(L>=8&&L<=128&&!(L&(L-1)),"quote grid");
 auto op=makeOperator(L,shape,seed,0);
 auto start=clockx::now();
 auto field=make_unique<Persistent>(op);
 auto elapsed=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-start).count();
 need(elapsed>0,"quote timer");
 int n=0;
 for(const auto&g:{"sparse","dense"}){
  auto b=makeBatch(op,g,seed,n,2);
  auto f=field->solve(op,b);auto ref=reference(b);
  need(f.centers==centerReference(b,ref),"quote center");
  checkBoxes(b,ref,f.boxes);n+=2;
 }
 cout<<"QUOTE "<<elapsed<<' '<<n<<'\n';
}
int main(int argc,char**argv){try{
 if(argc==2&&string(argv[1])=="controls"){
  controls();admissionControls();return 0;
 }
 if(argc==5&&string(argv[1])=="quote"){
  makeQuote(stoi(argv[2]),argv[3],stoi(argv[4]));return 0;
 }
 need(argc==7,"run arm L shape query_count seed quote_ns");
 string arm=argv[1],shape=argv[3];
 int L=stoi(argv[2]),nq=stoi(argv[4]),seed=stoi(argv[5]);Ns quote=stoll(argv[6]);
 need(L>=8&&L<=128&&!(L&(L-1))&&nq>=1&&nq<=8,"worker caps");
 Admission policy(arm,quote);
 auto begin=clockx::now();
 unique_ptr<Persistent> cache;
 Operator op{};int previous=-1,epoch=0,builds=0;
 int version;string geom;
 // Read one supplied operator/geometry event at a time. The admission object
 // has no access to a future event, lifetime, horizon, or version number.
 while(cin>>version>>geom){
  need(epoch<2048&&version>=0&&version<=2048&&version>=previous,"stream cap/order");
  need(geom=="sparse"||geom=="dense"||geom=="rectangle","geometry");
  bool newVersion=version!=previous;
  optional<Operator> incoming;
  if(newVersion)incoming.emplace(makeOperator(L,shape,seed,version));
  const Operator&source=newVersion?*incoming:op;
  auto b=makeBatch(source,geom,seed,epoch,nq);
  auto start=clockx::now();
  bool changed=newVersion&&!equalOperator(op,*incoming);
  if(newVersion)op=move(*incoming);
  previous=version;
  if(changed)cache.reset();
  policy.observe(changed);
  Ns before=policy.spent,fall=0,build=0;
  bool live=bool(cache),built=false;
  int eligible=-1,route=0;
  vector<Box> boxes;vector<Z> centers;
  if(arm=="reference"){
   auto r=reference(b);centers=centerReference(b,r);boxes=move(r.boxes);
  }else{
   if(!live&&arm!="eager")eligible=int(selectFusion(b,batchPolicy));
   if(live||(arm!="batch"&&policy.buy(eligible==1))){
    if(!cache){
     auto t=clockx::now();cache=make_unique<Persistent>(op);
     build=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-t).count();
     need(build>0,"build time");built=true;builds++;
    }
    auto a=cache->solve(op,b);boxes=move(a.boxes);centers=move(a.centers);route=2;
   }else{
    auto t=clockx::now();
    if(eligible==1){
     rootcache.clear();auto a=runFusion(b,parentPolicy);rootcache.clear();
     need(!a.fallback,"batch fallback");
     boxes=move(a.boxes);centers=move(a.centers);route=1;
    }else{
     auto a=execute(b,-1,-1,parentPolicy);boxes=move(a.boxes);
    }
    fall=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-t).count();
    policy.pay(fall);
   }
  }
  Ns service=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-start).count();
  need(service>0&&service>=build&&service>=fall&&boxes.size()==size_t(nq),"service/output");
  for(int j=0;j<nq;j++){
   auto&q=b.proto.q[j];auto&v=boxes[j];
   need(v.first<=v.second&&100*(v.second-v.first)<=S*q.D,"radius");
   cout<<"Q "<<epoch<<' '<<j<<' '<<v.first<<' '<<v.second<<' '<<S*q.D<<' ';
   if(centers.empty())cout<<"-";else cout<<centers[j];cout<<'\n';
  }
  cout.flush();
  auto cumulative=chrono::duration_cast<chrono::nanoseconds>(clockx::now()-begin).count();
  cout<<"T "<<epoch<<' '<<service<<' '<<cumulative<<' '<<route<<' '<<built<<' '
      <<version<<' '<<changed<<' '<<eligible<<' '<<before<<' '<<policy.spent<<' '
      <<fall<<' '<<build<<' '<<policy.age<<' '<<live<<'\n';
  cout.flush();epoch++;
 }
 need(cin.eof()&&epoch>0,"stream ending");
 cache.reset();cout<<"END "<<epoch<<' '<<builds<<'\n';
}catch(const exception&e){cerr<<e.what()<<'\n';return 1;}}

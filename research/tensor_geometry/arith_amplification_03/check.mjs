// Exact finite regressions for the inequalities in README.md.
// Node/V8, no dependencies; integer and rational comparisons only.
const B=BigInt;
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
let density=0, aperture=0, mirror=0, packing=0, reuse=0, exponent=0;
// b in [2,3], 0<lambda<=1, z<=0; check density ratio <= lambda^2.
// Squaring the density ratio reduces to 1+z^2<=lambda^2+(z-b)^2.
for(let b=8n;b<=12n;b++)for(let z=-400n;z<=0n;z++)for(let L=1n;L<=4n;L++){
 const den=16n;
 assert(den+z*z<=L*L+(z-b)*(z-b),"density ratio");
 density++;
}
// On old slope z in [-2,-1], b in [2,3], lambda<=1,
// lambda^2+(z-b)^2<=26; lower bound w_lambda>=lambda^2/(2*26^(3/2)).
// On new slope t in [-1/2,1/2], old slope b+lambda*t is in [2,3] for b=5/2.
for(let z=-80n;z<=-40n;z++)for(let L=1n;L<=40n;L++){
 assert(L*L+(z-100n)**2n<=26n*1600n,"lower exposure denominator");
 assert(80n*2n<=200n-L&&200n+L<=120n*2n,"output aperture");
 aperture++;
}
// For reflected seed V'=(b-1,-lambda), K0 contains (-W,0) and
// (W(1+b),lambda W). For positive gain and r<0 the slope cone
// |s|<lambda |r| follows by the two coefficient inequalities.
for(let b=8n;b<=12n;b++)for(let W=1n;W<=200n;W++){
 assert(W*(4n+b)-(b-4n)>=4n*(W+1n),"positive-s cone");
 assert(4n*W+b-4n>=4n,"negative-s cone");
 mirror++;
}
// Number of lattice points in an integral-basis coefficient box
// with |coeff|<=B0*exp(h) (here take exp(h)=2^H).
for(let d=1n;d<=8n;d++)for(let H=0n;H<=12n;H++)for(let B0=1n;B0<=4n;B0++){
 const cardinality=(2n*B0*(2n**H)+1n)**d;
 assert(cardinality<=((2n*B0+1n)*(2n**H))**d,"alphabet capacity");
 packing++;
}
// Reuse: joint alphabet of r sources of q^n states, with n(m+A)
// base digits, is at most q^(n(m+A+r)), by multiplication of counts.
for(let q of [2n,3n,5n,7n])for(let n=1n;n<=4n;n++)for(let m=1n;m<=12n;m++)
for(let A=0n;A<=3n;A++)for(let r=0n;r<=6n;r++){
 assert((q**(n*m))*(q**(n*A))*(q**n)**r===q**(n*(m+A+r)),"joint alphabet");
 reuse++;
}
// delta=t/10^7, xi=delta/1000, lambda=m^(-eps), eps=1/10.
// 2+12xi-2eps < 2. Also the actual lower-budget exponent for
// fixed floors is 2+3xi-2eps; both are power-subquadratic.
const den=10000000000n;
for(let t=1n;t<10000n;t++){
 const xi=t,eps=den/10n;
 assert(12n*xi<2n*eps,"upper exponent");
 assert(3n*xi<2n*eps,"lower exponent");
 exponent++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact integer/rational",density,aperture,mirror,packing,reuse,exponent,total:density+aperture+mirror+packing+reuse+exponent}));

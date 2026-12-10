"""Public toy elliptic-curve HSP states and compression at specified cuts.

Exact group arithmetic, ideal Z_q Fourier transforms, finite dense channels.
All group tables and character transforms are charged as toy enumerations.
No device, key service, circuit synthesis, or cryptographic-scale routine.
"""
from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction
import json
from pathlib import Path

import numpy as np
import sympy as sp

HERE = Path(__file__).resolve().parent
TOL = 3e-10


@dataclass(frozen=True)
class Curve:
    p: int
    a: int
    b: int
    generator: tuple[int, int]
    q: int

    def on_curve(self, point):
        return point is None or (point[1]**2-point[0]**3-self.a*point[0]-self.b) % self.p == 0

    def add(self, left, right):
        if left is None: return right
        if right is None: return left
        x, y = left; u, v = right; p = self.p
        if x == u and (y+v) % p == 0: return None
        slope = ((3*x*x+self.a)*pow(2*y, -1, p) if left == right
                 else (v-y)*pow(u-x, -1, p)) % p
        result = ((slope*slope-x-u) % p, 0)
        return (result[0], (slope*(x-result[0])-y) % p)

    def multiply(self, scalar, point):
        result = None
        while scalar:
            if scalar & 1: result = self.add(result, point)
            point = self.add(point, point); scalar >>= 1
        return result

    def orbit(self):
        points = []; point = None
        for _ in range(self.q):
            points.append(point); point = self.add(point, self.generator)
        if point is not None or len(set(points)) != self.q:
            raise ValueError("Fixture generator does not have the declared prime order")
        return points


CURVES = [Curve(5,4,2,(3,1),3), Curve(5,3,2,(1,1),5),
          Curve(5,2,1,(0,1),7), Curve(7,1,6,(1,1),11),
          Curve(7,0,3,(1,2),13), Curve(11,2,4,(0,2),17),
          Curve(13,0,2,(1,4),19)]


def basis_for(curve):
    orbit = curve.orbit()
    basis = [None] + sorted(point for point in orbit if point is not None)
    index = {point: i for i, point in enumerate(basis)}
    orbit_indices = np.array([index[point] for point in orbit])
    characters = np.zeros((curve.q, curve.q), complex)
    characters[orbit_indices] = np.exp(2j*np.pi*np.outer(np.arange(curve.q),np.arange(curve.q))/curve.q)/np.sqrt(curve.q)
    return basis, index, orbit_indices, characters


def public_tables(curve, public_key):
    """Build only from public P,Q,q. Toy enumeration has q^2 entries."""
    basis, index, orbit_indices, characters = basis_for(curve)
    p_points = [curve.multiply(a, curve.generator) for a in range(curve.q)]
    q_points = [curve.multiply(b, public_key) for b in range(curve.q)]
    table = np.array([[index[curve.add(a,b)] for b in q_points] for a in p_points])
    translations = np.array([[index[curve.add(point,b)] for point in basis] for b in q_points])
    return table, translations, orbit_indices, characters


def oracle_distribution(table, labels=None, phase=False):
    q = len(table)
    if labels is None: labels = np.arange(q)
    values = np.asarray(labels)[table]
    if phase:
        amplitude = (1-2*values).astype(complex)/q
        return np.abs(np.fft.fft2(amplitude,norm="ortho"))**2
    count = int(np.max(values))+1
    amplitude = np.zeros((q,q,count),complex)
    a,b = np.indices((q,q)); amplitude[a,b,values] = 1/q
    return np.sum(np.abs(np.fft.fft2(amplitude,axes=(0,1),norm="ortho"))**2,axis=2)


def channel_distribution(table, translations, orbit_indices, operators, cut="mid"):
    q = len(table); result = np.zeros((q,q))
    for operator in operators:
        if cut == "terminal":
            amplitude = operator[:,table].transpose(1,2,0)/q
        else:
            amplitude = np.empty((q,q,q),complex)
            first = operator[:,orbit_indices].T/q
            for b in range(q):
                amplitude[:,b,:] = first[:,np.argsort(translations[b])]
        result += np.sum(np.abs(np.fft.fft2(amplitude,axes=(0,1),norm="ortho"))**2,axis=2)
    return result


def spectral_distribution(operators, characters, secret):
    q = len(characters); transition = np.zeros((q,q))
    for operator in operators:
        transition += np.abs(characters.conj().T @ operator @ characters)**2
    s,t = np.indices((q,q))
    return transition[(-t*pow(secret,-1,q)) % q,(-s) % q]/q


def scores(distribution, curve, public_key):
    """Classical ratio decoder uses public point verification, no secret input."""
    q=curve.q; recovery=0.0; relation=0.0
    for s in range(q):
        for t in range(q):
            if s == 0:
                if t == 0: relation += distribution[s,t]
                continue
            guess=(t*pow(s,-1,q)) % q
            if curve.multiply(guess,curve.generator)==public_key:
                relation+=distribution[s,t]; recovery+=distribution[s,t]
    return {"fourier_relation_probability":float(relation),"verified_ratio_recovery":float(recovery),
            "trivial_outcome_probability":float(distribution[0,0])}


def partitions(q,k):
    return [np.diag([float(first<=i<min(first+k,q)) for i in range(q)])
            for first in range(0,q,k)]


def load_fusion_frames():
    frames={}
    for frame in json.loads((HERE/'frame_witnesses.json').read_text())['frames']:
        metric=sp.Matrix([[sp.Rational(x) for x in row] for row in frame['metric']])
        projections=[sp.Matrix([[sp.Rational(x) for x in row] for row in matrix]) for matrix in frame['projectors']]
        weights=[sp.Rational(x) for x in frame['weights']]
        total=sp.zeros(metric.rows)
        for p,c in zip(projections,weights):
            assert p*p==p and p.T*metric==metric*p
            total+=c*p
        assert total==sp.eye(metric.rows)
        assert all(metric[:j,:j].det()>0 for j in range(1,metric.rows+1))
        transform=np.linalg.cholesky(np.array(metric,float)).T
        inverse=np.linalg.inv(transform)
        operators=[np.sqrt(float(c))*transform@np.array(p,float)@inverse for p,c in zip(projections,weights)]
        frames[metric.rows]=(int(sp.trace(projections[0])),operators)
    return frames


def channel_roster(q,characters,frames,orbit_indices):
    rows=[("identity",q,1,[np.eye(q)],"identity")]
    translation=np.zeros((q,q))
    for a in range(q):translation[orbit_indices[(a+1)%q],orbit_indices[a]]=1
    rows.append(("public_point_translation",q,1,[translation],"one addition of the public generator"))
    for k in sorted({1, max(1,(q-1)//2), 1<<((q-1).bit_length()-1)}):
        ops=partitions(q,k)
        rows.append((f"point_partition_k{k}",k,len(ops),ops,"canonical point table"))
        rows.append((f"character_partition_k{k}",k,len(ops),[characters@p@characters.conj().T for p in ops],
                     "full q-point character transform; toy table cost grows with q"))
    if q in frames:
        k,ops=frames[q]
        rows.extend([("fusion_point_basis",k,4,ops,"TGB02 dense projectors in point basis"),
                     ("fusion_character_rotated",k,4,[characters@p@characters.conj().T for p in ops],
                      "TGB02 dense projectors after full character transform")])
    known=characters[:,1]
    reset=[np.outer(known,np.eye(q)[i]) for i in range(q)]
    rows.append(("known_character_reset",1,1,reset,"free known character preparation assumption; q hidden Kraus indices"))
    return rows


def compressed_point_label(point):
    # Infinity has its own code. x plus y parity distinguishes the two roots.
    return 0 if point is None else 1+2*point[0]+(point[1]&1)


def fraction_pair(value):
    value=Fraction(value);return [value.numerator,value.denominator]


def run_study():
    frames=load_fusion_frames(); cases=[]; checks=0; worst=0.0; total_keys=0; channel_cases=0; hash_cases=0
    def check(condition):
        nonlocal checks
        assert condition;checks+=1
    for curve in CURVES:
        q=curve.q; basis,index,orbit_indices,characters=basis_for(curve)
        check(all(curve.on_curve(point) for point in basis))
        check(np.max(np.abs(characters.conj().T@characters-np.eye(q)))<TOL)
        codes=[compressed_point_label(p) for p in basis]
        check(len(set(codes))==q)
        mask_bits=max(codes).bit_length(); masks=range(1<<mask_bits)
        hashes=[[int((mask&code).bit_count()%2) for code in codes] for mask in masks]
        worst_terminal=0.0; channel_rows=[]; hash_rows=[]
        roster=channel_roster(q,characters,frames,orbit_indices)
        for name,k,z,ops,basis_cost in roster:
            check(np.max(np.abs(sum(p.conj().T@p for p in ops)-np.eye(q)))<TOL)
            check(all(np.linalg.matrix_rank(p,tol=1e-9)<=k for p in ops))
        for secret in range(1,q):
            total_keys+=1;public_key=curve.multiply(secret,curve.generator)
            table,translations,orbit_indices,characters=public_tables(curve,public_key)
            ideal=oracle_distribution(table)
            check(abs(scores(ideal,curve,public_key)['verified_ratio_recovery']-(q-1)/q)<TOL)
            for name,k,z,ops,basis_cost in roster:
                channel_cases+=1
                observed=channel_distribution(table,translations,orbit_indices,ops)
                formula=spectral_distribution(ops,characters,secret)
                residual=float(np.max(np.abs(observed-formula)));worst=max(worst,residual)
                check(residual<TOL);check(abs(observed.sum()-1)<TOL)
                terminal=channel_distribution(table,translations,orbit_indices,ops,cut='terminal')
                delta=float(np.max(np.abs(terminal-ideal)));worst_terminal=max(worst_terminal,delta)
                check(delta<TOL)
                result=scores(observed,curve,public_key)
                fe=sum(abs(np.trace(p))**2 for p in ops)/q**2
                check(result['fourier_relation_probability']+TOL>=fe)
                check(result['fourier_relation_probability']<=min(1,z*k/q)+TOL)
                if name.startswith('point_partition'):
                    check(abs(result['fourier_relation_probability']-fe)<TOL)
                if name.startswith('character_partition'):
                    check(abs(result['verified_ratio_recovery']-(q-1)/q)<TOL)
                if name=='public_point_translation':
                    check(abs(fe)<TOL)
                    check(abs(result['verified_ratio_recovery']-(q-1)/q)<TOL)
                extra={}
                if name=='known_character_reset':
                    good_t=[t for t in range(q) if curve.multiply((-t)%q,curve.generator)==public_key]
                    alternative=float(observed[:,good_t].sum())
                    check(abs(alternative-1)<TOL)
                    extra['known_character_decoder_recovery']=alternative
                if secret==1:
                    channel_rows.append({'name':name,'quantum_message_dimension':k,
                         'quantum_message_qubits':(k-1).bit_length(),'actual_classical_outcomes':z,
                         'classical_fixed_bits':(z-1).bit_length(),'composite_kraus_count':len(ops),
                         'entanglement_fidelity':float(fe),**result,**extra,'basis_implementation_cost':basis_cost,
                         'mid_cut_location':'after aP before controlled +bQ',
                         'point_register_qubits_after_decode':(q-1).bit_length(),
                         'peak_width_reduction_established':False})
            bit_mean=np.zeros_like(ideal);phase_mean=np.zeros_like(ideal)
            per_hash=[]
            for mask,labels in zip(masks,hashes):
                hash_cases+=1
                bit=oracle_distribution(table,labels);phase=oracle_distribution(table,labels,phase=True)
                bit_mean+=bit/len(hashes);phase_mean+=phase/len(hashes)
                count0=labels.count(0);count1=q-count0
                p_bit=Fraction(1)-Fraction(count0*count0+count1*count1,q*q)
                p_phase=Fraction(1)-Fraction((count0-count1)**2,q*q)
                bit_score=scores(bit,curve,public_key);phase_score=scores(phase,curve,public_key)
                check(abs(bit_score['fourier_relation_probability']-1)<TOL)
                check(abs(phase_score['fourier_relation_probability']-1)<TOL)
                check(abs(bit_score['verified_ratio_recovery']-float(p_bit))<TOL)
                check(abs(phase_score['verified_ratio_recovery']-float(p_phase))<TOL)
                if secret==1:per_hash.append({'mask':mask,'fiber_sizes':[count0,count1],
                    'value_hash_recovery_exact':fraction_pair(p_bit),'phase_hash_recovery_exact':fraction_pair(p_phase)})
            delta0=np.zeros_like(ideal);delta0[0,0]=1
            bit_error=float(np.max(np.abs(bit_mean-(ideal+delta0)/2)))
            phase_error=float(np.max(np.abs(phase_mean-ideal)))
            worst=max(worst,bit_error,phase_error)
            check(bit_error<TOL);check(phase_error<TOL)
            if secret==1:hash_rows=per_hash
        best=max(hash_rows,key=lambda row:Fraction(*row['phase_hash_recovery_exact']))
        fixed_sign=next(row for row in hash_rows if row['mask']==1)
        check(fixed_sign['fiber_sizes']==[(q+1)//2,(q-1)//2])
        check(Fraction(*fixed_sign['phase_hash_recovery_exact'])==Fraction(q*q-1,q*q))
        cases.append({'curve':{'field_prime':curve.p,'a':curve.a,'b':curve.b,'generator':list(curve.generator),'group_order':q},
            'all_nonzero_keys_checked':q-1,'example_key_for_display_only':1,
            'group_basis':[None if p is None else list(p) for p in basis],
            'public_point_hash_encoding':codes,'public_hash_seed_bits':mask_bits,
            'hash_family_size':len(hashes),'public_oracle_table_entries_per_key':q*q,
            'point_table_entries':q,'character_basis_dense_entries':q*q,
            'channel_results':channel_rows,'terminal_maximum_distribution_residual':worst_terminal,
            'hash_results':hash_rows,'best_hash':best,'fixed_affine_sign_hash':fixed_sign,
            'ideal_recovery_exact':[q-1,q],'mean_value_hash_recovery_exact':fraction_pair(Fraction(q-1,2*q)),
            'mean_phase_hash_recovery_exact':[q-1,q],
            'hash_resource_scope':{'value_output_qubits':1,'phase_target_qubits':1,
                'control_registers':2,'qubits_per_control_register':(q-1).bit_length(),
                'direct_hash_arithmetic_workspace':'unresolved; full public group table used for CPU simulation',
                'semiclassical_recycling_composed':False,'native_circuit_synthesized':False}})
    return {'study':'TGB-03 ideal elliptic-curve Fourier recovery under compression',
            'qpu_seconds':0,'arithmetic':'exact finite-field group operations; float64 ideal Z_q Fourier transforms',
            'checks':checks,'curves':len(CURVES),'nonzero_private_key_fixtures':total_keys,
            'channel_key_cases':channel_cases,'hash_key_cases':hash_cases,
            'maximum_formula_residual':worst,'cases':cases,
            'scope':'Tiny public groups, all nonzero keys, table synthesis charged. This study establishes output and cut behavior; full circuit peak qubits require reversible arithmetic synthesis.'}


if __name__=='__main__':
    print(json.dumps(run_study(),indent=2,sort_keys=True))

#!/usr/bin/env python3
"""Read-only allocation/target screen for APP04G; no submission path.
Only --live queries an already configured local IBM account. Never stores credentials.
A positive result cannot establish scheduling/billing or hardware readiness.
"""
import argparse,importlib.util,json,math
from datetime import datetime,timezone
from pathlib import Path
P=Path(__file__).resolve().parent

def check(live):
    p=json.loads((P/'planning.json').read_text())
    r={'schema':'app04g-read-only-allocation-screen-v1','historical_balance_s':p['historical_balance_s'],'reserve_s':p['reserve_s'],'live_balance_verified':False,'hardware_ready':False,'submission_attempts':0,'qpu_seconds_spent':0,'status':'HOLD_DEVICE'}
    if not live:
        r['blocker']='Live query not requested';return r
    missing=[m for m in ('qiskit','qiskit_ibm_runtime') if importlib.util.find_spec(m) is None]
    if missing:
        r['blocker']='Missing SDK modules: '+', '.join(missing);return r
    try:
        from qiskit_ibm_runtime import QiskitRuntimeService
        # Account resolution follows the locally configured SDK. No token
        # parameters, account discovery/export, submission or scheduler probe.
        s=QiskitRuntimeService()
        u=s.usage();remaining=u['usage_remaining_seconds']
        if isinstance(remaining,bool) or not isinstance(remaining,(float,int)) or not math.isfinite(remaining) or remaining<0:raise ValueError('usage field')
        r.update(live_balance_verified=True,live_balance_s=remaining,headroom_s=remaining-p['reserve_s'],checked_at_utc=datetime.now(timezone.utc).isoformat())
        b=s.backend('ibm_fez');c=b.configuration();status=b.status()
        delay=c.default_rep_delay
        if isinstance(delay,bool) or not isinstance(delay,(float,int)) or not math.isfinite(delay) or delay<0:raise ValueError('rep delay')
        r.update(backend='ibm_fez',operational=bool(status.operational),default_rep_delay_s=delay,required_instructions_advertised=set(('measure','reset','if_else'))<=set(c.supported_instructions),max_shots=c.max_shots,max_experiments=c.max_experiments)
        r['conditional_roster_screen']=[{'shots_per_arm':x['n_per_algorithm'],'phase_controls':x['phase_controls'],'serial_delay_only_s':(x['total_shots']-x['pubs'])*delay,'delay_only_within_headroom':(x['total_shots']-x['pubs'])*delay<=r['headroom_s']} for x in p['roster']]
        r['blocker']='Current physical circuit validation, schedule, conservative complete charge bound and explicit cap authorization outstanding'
    except Exception as e:
        # Never emit the exception body; it may contain account identifiers.
        r['blocker']='Read-only account or backend query incomplete: '+type(e).__name__
    return r
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--live',action='store_true');a.add_argument('--out',type=Path,required=True);z=a.parse_args();r=check(z.live);z.out.write_text(json.dumps(r,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n');print(json.dumps(r,sort_keys=True));assert not r['hardware_ready'] and r['submission_attempts']==0

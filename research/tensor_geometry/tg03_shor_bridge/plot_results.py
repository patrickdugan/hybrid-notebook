"""Plot source preservation and verified Shor recovery from the CPU receipt."""
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np

HERE=Path(__file__).resolve().parent
data=json.loads((HERE/'results/summary.json').read_text())
roster={row['name']:row for row in data['q7_channel_comparison']}
names=['identity','public_point_translation','point_partition_k3','character_partition_k3',
       'fusion_point_basis','fusion_character_rotated']
labels=['Identity (k=7, Z=1)','Public point translation (k=7, Z=1)',
        'Point-coordinate blocks (k=3, Z=3)','Character blocks (k=3, Z=3)',
        'TGB-02 frame in point basis (k=3, Z=4)','TGB-02 frame after character rotation (k=3, Z=4)']
y=np.arange(len(names))
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':11})
fig,ax=plt.subplots(figsize=(11.5,5.5))
ax.barh(y-.17,[100*roster[n]['entanglement_fidelity'] for n in names],height=.3,
        color='#5679AE',label='Source entanglement fidelity')
ax.barh(y+.17,[100*roster[n]['verified_ratio_recovery'] for n in names],height=.3,
        color='#007F73',label='Verified ratio-decoder recovery')
ax.set_yticks(y,labels);ax.invert_yaxis();ax.set_xlim(0,105)
ax.set_xlabel('Probability (%)');ax.set_title('Compression scored by the Shor task · subgroup order 7',pad=18)
ax.grid(axis='x',alpha=.2);ax.set_axisbelow(True)
ax.spines[['top','right','left']].set_visible(False)
ax.legend(loc='lower right',frameon=False,fontsize=9)
fig.text(.5,.025,'Ideal Z₇ Fourier simulation. k counts message dimensions; Z counts transmitted outcomes.\n'
         'Character transforms use charged toy tables. Arithmetic decoding restores the full point register.',
         ha='center',fontsize=9,color='#444444')
fig.tight_layout(rect=(0,.1,1,1))
out=HERE/'figures';out.mkdir(exist_ok=True)
for ext in ('png','pdf'):fig.savefig(out/f'shor_task_compression.{ext}',dpi=180)
plt.close(fig)
print('Wrote figures/shor_task_compression.png and .pdf')

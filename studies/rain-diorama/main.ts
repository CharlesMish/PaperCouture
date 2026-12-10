import { runStageStudy } from '../plum-stage/study';
import { rainBottomScene } from '../rain-bottom/scene';
import { opening, arrange, current } from '../rain-bottom/model';
const scene = rainBottomScene();
runStageStudy({ ...scene, hook: 'rainDiorama', saveKey: 'paper-couture:rain-diorama:1', photoName: 'a-little-rain',
  opening: () => { const a = opening(); arrange(a, 'tucked'); return a; },
  actions: [{ id: 'outfit', label: a => current(a) === 'pleated' ? 'Try the wrap skirt' : 'Try the pleated skirt',
    apply: a => arrange(a, current(a) === 'pleated' ? 'tucked' : 'pleated') }],
});

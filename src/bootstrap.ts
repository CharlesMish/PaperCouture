import { registerAtelierPapers } from '../studies/atelier/papers';
import { loadPersonalPapers } from './papers/personal';
import '../studies/atelier/type.css';
import './styles.css';

// Register imported sheets before validating a board or resolving a Refold URL.
registerAtelierPapers();
void loadPersonalPapers().then(() => import('./main'));

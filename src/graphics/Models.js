import { Mesh, LIFT } from './Mesh.js';
import { nature } from './Nature.js';
import { actor } from './Actors.js';
import { camp } from './Camp.js';
import { cave } from './Cave.js';

export function modelFor(key,frame,index) {
  const m=new Mesh();
  if (key.startsWith('char_')) actor(m,key,frame);
  else if (!nature(m,key) && !camp(m,key,frame,index) && !cave(m,key,frame,index)) return null;
  const model=m.finish();
  // The 2D mount already includes the screen lift. Restore the missing
  // depth so the barrel clears the tower rather than sinking into it.
  if (key.startsWith('turret_')) model.lift = (key==='turret_gun'?87.5:105)*2/LIFT;
  return model;
}

// Control for sim-check.mjs: the same check on the page with the new year party switched off. It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace('if (nowMs - start < CELEBRATE_MS)', 'if (false)');
if (broken === pageSim()) throw new Error('control could not find the party branch to break');
check(broken);
console.log('control passed: sim-check cannot tell a countdown with no party');

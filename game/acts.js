import {haunt} from './haunt-stage.js';
import {orbit} from './orbit-stage.js';
import {ridge} from './ridge-stage.js';
import {lantern} from './lantern-stage.js';
import {reef} from './reef-stage.js';
import {clock} from './clock-stage.js';
import {dragon} from './dragon-stage.js';
import {picnic} from './picnic-stage.js';
import {picnicTwo} from './picnic-two-stage.js';
import {splitCourse} from './split-course.js';

// Islands stay in their original map slots. Each act is its own course,
// including its own bell, flags, collectibles and rendering cache entry.
export const acts=[
  splitCourse(haunt),
  splitCourse(orbit),
  splitCourse(ridge),
  splitCourse(lantern),
  splitCourse(reef),
  splitCourse(clock),
  splitCourse(dragon),
  [{...picnic,act:1},picnicTwo],
];

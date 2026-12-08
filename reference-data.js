import { referenceCoreData } from './reference-core-data.js';
import { starterQuizzes } from './quizzes-starter-data.js';
import { intermediateQuizzes } from './quizzes-intermediate-data.js';
import { expertQuizzes } from './quizzes-expert-data.js';

export const referenceData = {
  ...referenceCoreData,
  quizzes: [...starterQuizzes, ...intermediateQuizzes, ...expertQuizzes],
};

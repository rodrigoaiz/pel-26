// Corrección de los ejercicios interactivos (sustituyen a las actividades H5P).
//
// Cada ejercicio es un `[data-exercise]`. Dentro, todo elemento con
// `data-answer` es un punto a calificar: un input, un select, un textarea, un
// fieldset de opciones (`data-choice`) o un elemento propio que publica su valor
// en `data-value` (sopa de letras). Las respuestas válidas se separan con `|`.

const normalize = (value: string, loose = false) => {
  let text = value
    .normalize('NFC')
    .toLocaleLowerCase('fr')
    .replace(/[’´`ʼ]/g, "'")
    .replace(/ /g, ' ')
    .replace(/\s*'\s*/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

  if (loose) {
    // Dictados y respuestas largas: la puntuación no cuenta.
    text = text.replace(/[.,;:!?¿¡«»"“”…()-]/g, ' ').replace(/\s+/g, ' ').trim();
  } else {
    text = text.replace(/[.\s]+$/g, '');
  }

  return text;
};

const getValue = (element: HTMLElement) => {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
    return element.value;
  }

  if (element.matches('fieldset[data-choice]')) {
    return element.querySelector<HTMLInputElement>('input:checked')?.value ?? '';
  }

  return element.dataset.value ?? '';
};

const isCorrect = (element: HTMLElement) => {
  const loose = element.hasAttribute('data-loose');
  const value = normalize(getValue(element), loose);
  if (!value) return false;
  return (element.dataset.answer ?? '').split('|').some((answer) => normalize(answer, loose) === value);
};

const stateTarget = (element: HTMLElement) => element.closest<HTMLElement>('[data-item]') ?? element;

const clearStates = (exercise: HTMLElement) => {
  exercise.querySelectorAll<HTMLElement>('[data-state]').forEach((element) => element.removeAttribute('data-state'));
};

const setFeedback = (exercise: HTMLElement, message: string, tone?: 'good' | 'partial') => {
  const feedback = exercise.querySelector<HTMLElement>('[data-exercise-feedback]');
  if (!feedback) return;
  feedback.textContent = message;
  if (tone) feedback.dataset.tone = tone;
  else delete feedback.dataset.tone;
};

const check = (exercise: HTMLElement) => {
  const targets = [...exercise.querySelectorAll<HTMLElement>('[data-answer]')];
  clearStates(exercise);
  let correct = 0;

  targets.forEach((element) => {
    const ok = isCorrect(element);
    if (ok) correct += 1;
    stateTarget(element).dataset.state = ok ? 'correct' : 'incorrect';
  });

  const total = targets.length;
  if (correct === total) {
    setFeedback(exercise, `¡Muy bien! ${correct} de ${total} respuestas correctas.`, 'good');
  } else {
    setFeedback(exercise, `${correct} de ${total} respuestas correctas. Revisa las marcadas en rojo y vuelve a intentarlo.`, 'partial');
  }
};

const showSolution = (exercise: HTMLElement) => {
  exercise.querySelectorAll<HTMLElement>('[data-answer]').forEach((element) => {
    const answer = (element.dataset.answer ?? '').split('|')[0];

    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
      element.value = answer;
    } else if (element instanceof HTMLSelectElement) {
      element.value = answer;
    } else if (element.matches('fieldset[data-choice]')) {
      element.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
        input.checked = input.value === answer;
      });
    }
  });

  exercise.dispatchEvent(new CustomEvent('exercise:solution'));
  clearStates(exercise);
  exercise.querySelectorAll<HTMLElement>('[data-answer]').forEach((element) => {
    stateTarget(element).dataset.state = 'solution';
  });
  setFeedback(exercise, 'Estas son las respuestas correctas. Pulsa «Reintentar» para hacerlo de nuevo.');
};

const reset = (exercise: HTMLElement) => {
  exercise.querySelectorAll<HTMLElement>('[data-answer]').forEach((element) => {
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
      element.value = '';
    } else if (element.matches('fieldset[data-choice]')) {
      element.querySelectorAll<HTMLInputElement>('input').forEach((input) => { input.checked = false; });
    }
  });

  exercise.dispatchEvent(new CustomEvent('exercise:reset'));
  clearStates(exercise);
  setFeedback(exercise, '');
};

export function initExercises() {
  document.querySelectorAll<HTMLElement>('[data-exercise]').forEach((exercise) => {
    if (exercise.dataset.exerciseReady) return;
    exercise.dataset.exerciseReady = 'true';

    exercise.querySelector('[data-exercise-check]')?.addEventListener('click', () => check(exercise));
    exercise.querySelector('[data-exercise-solution]')?.addEventListener('click', () => showSolution(exercise));
    exercise.querySelector('[data-exercise-reset]')?.addEventListener('click', () => reset(exercise));

    // Al cambiar una respuesta se quita su marca, para no confundir.
    exercise.addEventListener('input', (event) => {
      const target = event.target;
      if (target instanceof HTMLElement) stateTarget(target).removeAttribute('data-state');
    });
  });
}

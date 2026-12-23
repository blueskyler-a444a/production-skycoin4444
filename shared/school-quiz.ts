export function scoreSkySchoolQuiz(answers: number[], correctAnswers: number[]) {
  const score = answers.reduce((acc, answer, index) => acc + (answer === correctAnswers[index] ? 1 : 0), 0);
  const percent = correctAnswers.length ? Math.round((score / correctAnswers.length) * 100) : 0;
  return {
    score,
    percent,
    passed: percent >= 70,
  };
}

export const calculateDailyGoal = (weight, activity, climate) => {
  // Base water intake: 35ml per kg of body weight
  let baseGoal = weight * 35;

  // Activity adjustment
  if (activity === 'moderate') baseGoal += 500;
  if (activity === 'active') baseGoal += 1000;

  // Climate adjustment
  if (climate === 'hot') baseGoal += 500;

  return Math.round(baseGoal);
};

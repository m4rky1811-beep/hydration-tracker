const STORAGE_KEY = 'hydro_tracker_data';

export const saveState = (state) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

export const loadState = () => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return getInitialState();
  
  const state = JSON.parse(data);
  const today = new Date().toDateString();
  if (state.lastUpdateDate !== today) {
    state.currentIntake = 0;
    state.lastUpdateDate = today;
    state.goalReachedToday = false;
    state.streak = calculateStreak(state.history, state.dailyGoal);
  }
  return state;
};

const getInitialState = () => ({
  weight: 70,
  activity: 'moderate',
  climate: 'cool',
  dailyGoal: 2500,
  currentIntake: 0,
  streak: 0,
  lastUpdateDate: new Date().toDateString(),
  history: {}, 
  badges: [], 
  goalReachedToday: false,
  settings: {
    notifications: true,
    theme: 'ocean'
  }
});

const calculateStreak = (history, dailyGoal) => {
  let streak = 0;
  let checkDate = new Date();
  checkDate.setDate(checkDate.getDate() - 1); 

  while (true) {
    const dateStr = checkDate.toDateString();
    const dayData = history[dateStr];
    if (!dayData) break;
    
    const total = (typeof dayData === 'object') ? dayData.total : dayData;
    if (total >= dailyGoal) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
};

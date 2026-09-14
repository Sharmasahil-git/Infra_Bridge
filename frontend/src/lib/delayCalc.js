export function calculateAdvancedDelay(activities) {
  if (!activities || activities.length === 0) return 0;
  
  // The backend precisely calculates `schedule_variance` for each activity
  // based on actual start/end dates, planned dates, and current time.
  // We simply find the maximum schedule variance across all activities in this group.
  let maxVariance = 0;
  
  activities.forEach(a => {
    const variance = parseFloat(a.schedule_variance) || 0;
    if (variance > maxVariance) {
      maxVariance = variance;
    }
  });
  
  return Math.ceil(maxVariance);
}

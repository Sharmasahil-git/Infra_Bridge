/**
 * Calculates advanced delay for a set of activities by comparing planned vs actual dates,
 * projecting the expected end date based on progress and actual start date.
 */
export function calculateAdvancedDelay(activities) {
  if (!activities || activities.length === 0) return 0;
  
  let maxPlannedEnd = null;
  let maxProjectedEnd = null;
  
  activities.forEach(a => {
    const plannedStart = a.planned_start ? new Date(a.planned_start).getTime() : null;
    const plannedEnd = a.planned_end ? new Date(a.planned_end).getTime() : null;
    const actualStart = a.actual_start ? new Date(a.actual_start).getTime() : null;
    const actualEnd = a.actual_end ? new Date(a.actual_end).getTime() : null;
    
    // Update global planned bounds
    if (plannedEnd && (!maxPlannedEnd || plannedEnd > maxPlannedEnd)) maxPlannedEnd = plannedEnd;
    
    // Calculate projected end for this activity
    let projectedEnd = plannedEnd;
    
    if (a.status === "Completed" && actualEnd) {
      projectedEnd = actualEnd;
    } else if (actualStart) {
      // It has started. If actualEnd exists, use it. Else project it using baseline duration
      if (actualEnd) {
         projectedEnd = actualEnd;
      } else if (plannedStart && plannedEnd) {
         const plannedDuration = plannedEnd - plannedStart;
         projectedEnd = actualStart + plannedDuration;
         
         // Alternatively, if there's cumulative progress, project based on progress rate
         const progress = parseFloat(a.cumulative_progress) || 0;
         if (progress > 0 && progress < 100) {
            const now = Date.now();
            if (now > actualStart) {
               const timeSpent = now - actualStart;
               const estimatedTotal = timeSpent / (progress / 100);
               const progressBasedEnd = actualStart + estimatedTotal;
               projectedEnd = Math.max(projectedEnd, progressBasedEnd);
            }
         }
      }
    }
    
    if (projectedEnd && (!maxProjectedEnd || projectedEnd > maxProjectedEnd)) {
       maxProjectedEnd = projectedEnd;
    }
  });
  
  if (!maxPlannedEnd || !maxProjectedEnd) return 0;
  
  // Calculate variance in days between max projected end and max planned end
  const diffTime = maxProjectedEnd - maxPlannedEnd;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays > 0 ? diffDays : 0;
}

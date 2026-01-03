export const DemoProfiles = {
  make(role, batch){
    const safeRole = ['student','teacher','admin'].includes(role) ? role : 'student';
    const uid = 'demo_' + Math.random().toString(16).slice(2);
    const displayName = safeRole === 'student' ? 'RUET Student' : (safeRole === 'teacher' ? 'RUET Teacher' : 'RUET Admin');
    return {
      uid,
      email: safeRole + '@demo.local',
      displayName,
      role: safeRole,
      batch: String(batch || '23')
    };
  }
};

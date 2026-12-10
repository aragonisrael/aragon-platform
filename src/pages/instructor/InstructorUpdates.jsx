import React from 'react';
import InstructorHeroHeader, { INSTRUCTOR_HERO_STYLES } from '../../components/instructor/InstructorHeroHeader';
import { INSTRUCTOR_LAYOUT_STYLES } from '../../components/instructor/instructorLayoutStyles';
import InstructorUpdatesPanel from '../../components/instructor/InstructorUpdatesPanel';

export default function InstructorUpdates() {
  return (
    <div className="updates-main-container">
      <style>{`
        ${INSTRUCTOR_HERO_STYLES}
        ${INSTRUCTOR_LAYOUT_STYLES}
        .updates-main-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #050a14; width: 100%; }
      `}</style>
      <div className="app" role="main">
        <h2 style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>Updates Screen</h2>
        <InstructorHeroHeader pageLabel="עדכונים" />
        <div className="content-scroll">
          <InstructorUpdatesPanel />
        </div>
      </div>
    </div>
  );
}

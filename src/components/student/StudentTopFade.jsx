/** שכבת פייד עליונה משותפת: סגול כהה → שקוף, התוכן נעלם לתוכה בגלילה */
export function StudentTopFade() {
  return (
    <>
      <div className="student-top-fade" aria-hidden />
      <style>{`
        .student-top-fade {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: calc(118px + max(env(safe-area-inset-top, 0px), 10px));
          z-index: 90;
          pointer-events: none;
          background: linear-gradient(
            180deg,
            #05010f 0%,
            rgba(5, 1, 15, 0.96) 22%,
            rgba(8, 2, 22, 0.82) 42%,
            rgba(12, 4, 32, 0.52) 62%,
            rgba(12, 4, 32, 0.22) 78%,
            rgba(12, 4, 32, 0.06) 90%,
            transparent 100%
          );
        }
      `}</style>
    </>
  )
}

export default StudentTopFade

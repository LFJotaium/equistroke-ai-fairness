export interface SubmissionMetadata {
  projectTitle: string;
  systemName: string;
  courseName: string;
  studentNames: string;
  studentIds: string;
  lecturerName: string;
  submissionDate: string;
  systemUrl: string;
  repositoryUrl: string;
}

export function getDefaultSubmissionMetadata(): SubmissionMetadata {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://ais-pre-tfbezyesbmookx4sd3ad4f-112963993636.europe-west1.run.app';

  return {
    projectTitle: 'הוגנות אלגוריתמית, זיהוי הטיות וטיפול בנתונים בלתי מאוזנים בחיזוי סיכון לאירוע מוחי',
    systemName: 'EquiStroke AI',
    courseName: 'אתיקה יישומית בפיתוח מערכות AI',
    studentNames: 'שם הסטודנט/ית (ניתן לעריכה לפני ייצוא)',
    studentIds: 'ת.ז. (ניתן לעריכה)',
    lecturerName: 'צוות הקורס',
    submissionDate: '30.12.26',
    systemUrl: origin,
    repositoryUrl: 'https://github.com/LFJotaium/equistroke-ai-fairness',
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

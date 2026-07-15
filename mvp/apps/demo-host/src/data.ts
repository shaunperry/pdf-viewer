// Mock attachment records for the host app. `url` points at the generated
// sample PDFs in /public/samples (see scripts/gen-samples.mjs).
export interface Attachment {
  id: string;
  name: string;
  format: 'pdf' | 'png';
  uploadedOn: string;
  uploadedBy: string;
  url?: string; // present for openable PDFs
}

export const attachments: Attachment[] = [
  {
    id: '1',
    name: 'AUXILIARYWATERLAW (1).pdf',
    format: 'pdf',
    uploadedOn: '2026-02-27 11:46 AM',
    uploadedBy: 'Trish',
    url: '/samples/auxiliary-water-law.pdf',
  },
  {
    id: '2',
    name: 'S20260209142711.pdf',
    format: 'pdf',
    uploadedOn: '2026-02-27 11:42 AM',
    uploadedBy: 'Trish',
    url: '/samples/appendix.pdf',
  },
  {
    id: '3',
    name: 'Screenshot 2026-02-10 133523.png',
    format: 'png',
    uploadedOn: '2026-02-13 01:53 PM',
    uploadedBy: 'Trish',
  },
  {
    id: '4',
    name: 'S20260209145459.pdf',
    format: 'pdf',
    uploadedOn: '2026-02-09 02:56 PM',
    uploadedBy: 'Trish',
    url: '/samples/appendix.pdf',
  },
  {
    id: '5',
    name: 'big.pdf',
    format: 'pdf',
    uploadedOn: '2026-01-08 02:20 PM',
    uploadedBy: 'Trish',
    url: '/samples/big.pdf',
  },
];

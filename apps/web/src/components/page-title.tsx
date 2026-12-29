/** React moves this to the document head. */
export const PageTitle = ({ children }: { children: string }) => (
  <title>{`${children} | Event Portal`}</title>
);

export default function Pager({ data, page, setPage }) {
  if (page === 1 && !(data?.totalPages > 1)) return null;
  return (
    <div className="caps mt-8 flex flex-wrap items-center justify-center gap-5">
      <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {data?.totalPages || 1}
      </span>
      <button disabled={!data || page >= data.totalPages} onClick={() => setPage(page + 1)}>
        Next
      </button>
    </div>
  );
}

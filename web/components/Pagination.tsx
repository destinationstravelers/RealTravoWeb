"use client";

type Props = {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
};

export default function Pagination({ page, pageCount, onPageChange }: Props) {
  if (pageCount <= 1) return null;

  const pages = Array.from(new Set([1, page - 1, page, page + 1, pageCount]))
    .filter((value) => value > 0 && value <= pageCount)
    .sort((left, right) => left - right);

  return (
    <nav aria-label="Pagination" className="pagination">
      <button
        aria-label="Previous page"
        className="pagination-arrow"
        disabled={page === 1}
        onClick={() => onPageChange(page - 1)}
        type="button"
      >
        <span aria-hidden="true">‹</span>
      </button>
      {pages.map((pageNumber, index) => {
        const previous = pages[index - 1];
        return (
          <span className="pagination-item" key={pageNumber}>
            {previous !== undefined && pageNumber - previous > 1 && (
              <span aria-hidden="true" className="pagination-ellipsis">…</span>
            )}
            <button
              aria-current={pageNumber === page ? "page" : undefined}
              className={`pagination-page${pageNumber === page ? " active" : ""}`}
              onClick={() => onPageChange(pageNumber)}
              type="button"
            >
              {pageNumber}
            </button>
          </span>
        );
      })}
      <button
        aria-label="Next page"
        className="pagination-arrow"
        disabled={page === pageCount}
        onClick={() => onPageChange(page + 1)}
        type="button"
      >
        <span aria-hidden="true">›</span>
      </button>
    </nav>
  );
}

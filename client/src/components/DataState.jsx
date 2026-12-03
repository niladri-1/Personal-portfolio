import Loading from "./Loading";

const DataState = ({
  isLoading,
  error,
  isEmpty = false,
  onRetry,
  emptyMessage = "Nothing to show yet.",
  children,
}) => {
  if (isLoading) return <Loading />;

  if (error) {
    return (
      <div className="py-24 text-center" role="alert">
        <p className="text-lg text-gray-300 mb-2">Unable to load content</p>
        <p className="text-sm text-gray-500 mb-6">{error.message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-6 py-3 bg-white text-black rounded-full font-medium hover:bg-gray-100 transition-colors"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  if (isEmpty) {
    return <p className="py-24 text-center text-gray-400">{emptyMessage}</p>;
  }

  return children;
};

export default DataState;

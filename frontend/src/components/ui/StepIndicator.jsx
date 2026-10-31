export default function StepIndicator({ currentStep, totalSteps, labels = [] }) {
  return (
    <div className="w-full mb-8">
      <div className="flex items-center justify-between">
        {Array.from({ length: totalSteps }, (_, i) => {
          const step = i + 1;
          const isActive = step === currentStep;
          const isCompleted = step < currentStep;

          return (
            <div key={i} className="flex items-center flex-1 last:flex-none">
              {/* Step circle */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${
                    isCompleted
                      ? 'bg-vert text-white'
                      : isActive
                      ? 'bg-bordeaux text-white shadow-card'
                      : 'bg-vert-soft text-vert-line border-2 border-vert-line'
                  }`}
                >
                  {isCompleted ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    step
                  )}
                </div>
                {labels[i] && (
                  <span className={`mt-2 text-xs font-medium ${
                    isActive ? 'text-bordeaux' : isCompleted ? 'text-vert' : 'text-vert-line'
                  }`}>
                    {labels[i]}
                  </span>
                )}
              </div>
              {/* Connector line */}
              {i < totalSteps - 1 && (
                <div className={`flex-1 h-0.5 mx-3 transition-colors duration-300 ${
                  isCompleted ? 'bg-vert' : 'bg-vert-line'
                }`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

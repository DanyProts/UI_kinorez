import './StepIndicator.css';

interface StepIndicatorProps {
  steps: string[];
  activeStep: number;
}

export const StepIndicator = ({ steps, activeStep }: StepIndicatorProps) => {
  return (
    <nav className="stepper">
      {steps.map((step, index) => {
        const status =
          index === activeStep
            ? 'active'
            : index < activeStep
            ? 'completed'
            : 'upcoming';
        return (
          <div key={step} className={`stepper__item stepper__item--${status}`}>
            <span className="stepper__badge">{index + 1}</span>
            <span className="stepper__label">{step}</span>
          </div>
        );
      })}
    </nav>
  );
};

export default StepIndicator;


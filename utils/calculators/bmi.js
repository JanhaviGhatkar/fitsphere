export const calculateBMI = (weight, height) => {
  if (!weight || !height) {
    return null;
  }

  const heightInMeters = height / 100;

  return Number((weight / (heightInMeters * heightInMeters)).toFixed(2));
};

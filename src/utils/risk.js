const severityWeights = {
  low: 1,
  medium: 4,
  high: 7,
  critical: 10
};

const severityOrder = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1
};

function calculateRisk(findings) {
  const totalScore = findings.reduce((sum, finding) => sum + (severityWeights[finding.severity] || 0), 0);
  let riskLevel = "low";
  if (totalScore >= 25) {
    riskLevel = "critical";
  } else if (totalScore >= 15) {
    riskLevel = "high";
  } else if (totalScore >= 7) {
    riskLevel = "medium";
  }

  return {
    totalScore,
    riskLevel,
    severityWeights
  };
}

function sortFindings(findings) {
  return [...findings].sort((left, right) => {
    const severityDelta = severityOrder[right.severity] - severityOrder[left.severity];
    if (severityDelta !== 0) {
      return severityDelta;
    }
    const scoreDelta = (right.score || severityWeights[right.severity] || 0) - (left.score || severityWeights[left.severity] || 0);
    if (scoreDelta !== 0) {
      return scoreDelta;
    }
    return right.id.localeCompare(left.id);
  });
}

module.exports = {
  severityWeights,
  calculateRisk,
  sortFindings
};

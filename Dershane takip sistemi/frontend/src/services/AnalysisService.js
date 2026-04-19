export class AnalysisService {
    // Gelecekteki Veri Bilimi modülü için altyapı

    static getStudentResults(studentId) {
        const results = JSON.parse(localStorage.getItem('examResults')) || [];
        return results.filter(r => r.studentId === studentId);
    }

    static saveExamResult(studentId, mathNet, scienceNet, turkishNet, socialNet) {
        const results = JSON.parse(localStorage.getItem('examResults')) || [];

        const newResult = {
            id: Date.now().toString(),
            studentId,
            date: new Date().toISOString().split('T')[0],
            mathNet,
            scienceNet,
            turkishNet,
            socialNet,
            totalNet: mathNet + scienceNet + turkishNet + socialNet
        };

        results.push(newResult);
        localStorage.setItem('examResults', JSON.stringify(results));

        return { success: true, message: "Sınav sonucu eklendi. (Veri bilimi modeli tetiklenecek)" };
    }

    // Gelecekteki yapay zeka analiz motoru (Prediction/Suggestion mock)
    static generateAIRecommendations(studentId) {
        const results = this.getStudentResults(studentId);
        if (results.length === 0) {
            return "Analiz için yeterli veri yok.";
        }

        // Basit mock kural tabanlı analiz
        const lastResult = results[results.length - 1];
        let suggestions = [];

        if (lastResult.mathNet < 15) {
            suggestions.push("Matematik temellerinizi güçlendirmek için ek etüt almalısınız.");
        }
        if (lastResult.scienceNet < 10) {
            suggestions.push("Fen bilimleri dersinde daha fazla pratik yapmanız önerilir.");
        }

        return suggestions.length > 0 ? suggestions.join(' ') : "Harika ilerliyorsunuz! Böyle devam edin.";
    }
}

// js/destruction-frames.js
export function generateDestructionFrame(progress, className) {
    // Создаём canvas для генерации изображения
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');

    // Фон
    ctx.fillStyle = '#8faaba';
    ctx.fillRect(0, 0, 200, 200);

    // Текст класса
    ctx.fillStyle = '#2a4050';
    ctx.font = 'bold 24px "Rubik", sans-serif';
    ctx.fillText(className, 30, 100);

    // Индикатор прогресса (для наглядности)
    ctx.fillStyle = '#c44536';
    ctx.fillRect(10, 10, progress * 180, 20);

    // Возвращаем как dataURL
    return canvas.toDataURL();
}
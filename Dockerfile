FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
# คัดลอกไฟล์ทั้งหมด (รวมถึง index.html, script.js, style.css) เข้าไปใน container
COPY . . 
EXPOSE 5000
CMD ["node", "server.js"]
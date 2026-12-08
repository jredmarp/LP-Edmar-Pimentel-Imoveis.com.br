FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY index.html styles.css crm-form.css app.js favicon.svg manus-routes.json server.js ./
COPY images ./images
EXPOSE 3000
CMD ["node", "server.js"]

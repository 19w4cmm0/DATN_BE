const chapterRoutes = require('./chapter.route');
const vbeeRoutes = require('./vbee.route');
const userRoutes = require('./user.route');
const authRoutes = require('./auth.route');
const novelRoutes = require('./novel.route');
const textRoutes = require('./text.route');
const gcsRoutes = require('./gcs.js');
const ttsRoutes = require('./tts.route');


module.exports = (app) => {
    app.use('/api/chapter', chapterRoutes);
    app.use('/api/vbee', vbeeRoutes);
    app.use('/api/auth', authRoutes);
    app.use('/api/novel', novelRoutes);
    app.use('/api/user', userRoutes);
    app.use('/api/document', textRoutes);
    app.use('/api/gcs', gcsRoutes);
    app.use('/api/tts', ttsRoutes);

}
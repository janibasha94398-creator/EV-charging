const express = require('express');
const router = express.Router();
const favouriteController = require('../controllers/favouriteController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/', favouriteController.addFavourite);
router.get('/', favouriteController.getFavourites);
router.delete('/:id', favouriteController.removeFavourite);

module.exports = router;

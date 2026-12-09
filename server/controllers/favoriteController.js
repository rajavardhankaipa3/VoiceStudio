const mongoose = require("mongoose");

const SpeechHistory = require("../models/SpeechHistory");

const {
  formatHistory
} = require("./historyController");

// Get favorite speeches

const getFavorites = async (req, res) => {

  try {

    const favorites = await SpeechHistory.find({

      user: req.user._id,

      isFavorite: true

    }).sort({ createdAt: -1 });

    return res.status(200).json({

      success: true,

      count: favorites.length,

      favorites: favorites.map(formatHistory)

    });

  } catch (error) {

    console.error(
      "Favorites error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve favorites."
    });

  }

};

// Add or remove favorite

const toggleFavorite = async (req, res) => {

  try {

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {

      return res.status(400).json({
        success: false,
        message: "Invalid history ID."
      });

    }

    const history = await SpeechHistory.findOneAndUpdate(

      {
        _id: id,
        user: req.user._id
      },

      [
        {
          $set: {
            isFavorite: {
              $not: ["$isFavorite"]
            }
          }
        }
      ],

      {
        returnDocument: "after",
        updatePipeline: true
      }

    );

    if (!history) {

      return res.status(404).json({
        success: false,
        message: "Speech history not found."
      });

    }

    return res.status(200).json({

      success: true,

      message: history.isFavorite
        ? "Added to favorites."
        : "Removed from favorites.",

      id: history._id,

      isFavorite: history.isFavorite

    });

  } catch (error) {

    console.error(
      "Favorite update error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Unable to update favorites."
    });

  }

};

module.exports = {
  getFavorites,
  toggleFavorite
};
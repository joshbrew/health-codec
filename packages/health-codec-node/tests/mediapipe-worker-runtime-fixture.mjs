// Synthetic test module. It exercises the packaged worker without models or vendor code.
export const FilesetResolver = {
  isSimdSupported: async () => true,
  forVisionTasks: async root => ({ root }),
};

export const PoseLandmarker = {
  async createFromOptions() {
    return {
      detectForVideo(image, _timestamp, _options, reply) {
        reply({ landmarks: [[{ x: image.data[0] / 256, y: 0.5, z: 0 }]], worldLandmarks: [] });
      },
      close() {},
    };
  },
};

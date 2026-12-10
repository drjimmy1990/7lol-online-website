/* حلول أونلاين — Code Constellations (prototype)
 * Source: GitNexus indexes of the real projects (files / nodes / flows / Leiden communities /
 * aggregated cross-community CALLS+IMPORTS). Client names are deliberately absent.
 *  - v2: a pretty, real-derived picture, not a node-for-node count. The legal galaxy is capped (dots).
 *  - bright clusters  = real communities, sized by their real symbol counts
 *  - dim halo         = the rest of the real nodes (files, folders, unclustered symbols)
 *  - lines            = real aggregated calls/imports between communities
 *  - dashed lines     = a part with no direct link, tied to its nearest linked part (for the picture)
 */
(function () {
  const PROJECTS = [
    { key: 'cloud-call', n: 606, files: 87, flows: 22, comms: 17,
      ids: ["comm_6","comm_10","comm_8","comm_3","comm_13","comm_16","comm_0","comm_1","comm_2","comm_4","comm_9","comm_14","comm_5","comm_7","comm_11","comm_12","comm_15"],
      sizes: [14,8,7,6,6,5,4,4,4,4,4,4,2,2,2,2,2],
      E: [["comm_9","comm_2","comm_9","comm_10","comm_13","comm_2"],["comm_14","comm_4","comm_1","comm_13","comm_1","comm_3"],[2,3,1,2,1,1]] },
    { key: 'resto-bots', n: 1137, files: 137, flows: 92, comms: 41,
      ids: ["comm_0","comm_20","comm_8","comm_13","comm_5","comm_3","comm_12","comm_18","comm_32","comm_1","comm_6","comm_23","comm_26","comm_2","comm_4","comm_7","comm_9","comm_16","comm_19","comm_24","comm_27","comm_37","comm_10","comm_11","comm_15","comm_29","comm_30","comm_33","comm_40","comm_17","comm_21","comm_22","comm_35","comm_36","comm_39","comm_14","comm_25","comm_28","comm_31","comm_34","comm_38"],
      sizes: [34,25,23,21,16,11,10,9,9,7,7,7,7,6,6,6,6,6,6,6,6,6,5,5,5,5,5,5,5,4,4,4,4,3,3,2,2,2,2,2,2],
      E: [["comm_0","comm_8","comm_8","comm_12","comm_32","comm_9","comm_33","comm_5","comm_12","comm_1","comm_2","comm_19","comm_8","comm_8","comm_18","comm_17","comm_8","comm_23","comm_26","comm_21","comm_21","comm_0","comm_12","comm_1","comm_19","comm_18","comm_23","comm_20","comm_8","comm_8","comm_12","comm_2","comm_2","comm_9","comm_16","comm_19","comm_10","comm_15","comm_5","comm_2","comm_4","comm_16","comm_10","comm_15","comm_8","comm_21","comm_3","comm_18","comm_6","comm_1","comm_20","comm_17","comm_1","comm_17"],["comm_3","comm_7","comm_26","comm_20","comm_20","comm_8","comm_13","comm_8","comm_19","comm_3","comm_19","comm_32","comm_16","comm_20","comm_19","comm_19","comm_19","comm_20","comm_8","comm_40","comm_8","comm_19","comm_13","comm_0","comm_13","comm_13","comm_13","comm_19","comm_9","comm_6","comm_8","comm_35","comm_5","comm_16","comm_19","comm_8","comm_19","comm_19","comm_20","comm_0","comm_19","comm_20","comm_20","comm_23","comm_5","comm_19","comm_0","comm_8","comm_8","comm_35","comm_16","comm_33","comm_2","comm_29"],[9,1,1,2,5,2,1,6,1,2,1,1,1,1,1,1,1,1,5,2,2,1,1,3,1,1,4,1,2,1,3,1,1,1,1,1,1,1,1,2,1,1,2,1,3,1,5,2,2,1,1,1,2,1]] },
    { key: 'wallet-pay', n: 1979, files: 179, flows: 165, comms: 80,
      ids: ["comm_52","comm_2","comm_55","comm_0","comm_33","comm_4","comm_19","comm_53","comm_9","comm_23","comm_34","comm_10","comm_13","comm_15","comm_28","comm_45","comm_56","comm_58","comm_61","comm_8","comm_17","comm_22","comm_27","comm_31","comm_40","comm_59","comm_60","comm_74","comm_1","comm_3","comm_5","comm_21","comm_37","comm_43","comm_57","comm_72","comm_73","comm_7","comm_11","comm_12","comm_14","comm_18","comm_24","comm_30","comm_71","comm_75","comm_6","comm_49","comm_16","comm_20","comm_25","comm_26","comm_47","comm_65","comm_66","comm_67"],
      sizes: [32,26,19,17,17,15,12,11,9,8,8,7,7,7,7,7,7,7,7,6,6,6,6,6,6,6,6,6,5,5,5,5,5,5,5,5,5,4,4,4,4,4,4,4,4,4,3,3,2,2,2,2,2,2,2,2],
      edges: "0>18:1,0>3:1,9>10:1,74>55:3,0>14:2,4>0:1,19>11:1,19>2:5,9>0:1,13>19:1,8>15:1,21>9:2,37>28:1,18>7:1,4>9:2,19>7:1,17>19:1,21>0:1,73>55:1,11>19:1,52>53:2,2>15:1,33>27:1,19>15:2,56>55:1,61>58:1,8>19:2,3>2:2,57>55:3,0>11:1,0>19:1,10>18:1,40>43:1,74>56:1,2>1:3,2>22:1,2>4:1,0>10:2,33>31:1,4>3:1,19>4:1,13>18:1,33>45:2,31>33:1,21>22:2,21>4:3,0>9:3,57>75:1,11>14:2,0>13:1,0>4:1,19>10:2,10>19:1,60>59:2,14>18:1,19>0:1,2>9:2,23>0:5,21>2:1,37>45:1,18>8:2,71>72:4,4>14:2,14>19:1,10>14:1,71>55:1,31>43:2,0>2:2,28>27:1,31>60:1,2>3:1,0>23:1,19>3:1,1>2:1,0>24:1,17>18:1,11>18:1,57>56:1" },
    { key: 'dropship', n: 1514, files: 157, flows: 108, comms: 29,
      ids: ["comm_10","comm_3","comm_4","comm_0","comm_9","comm_16","comm_12","comm_8","comm_20","comm_26","comm_7","comm_13","comm_25","comm_2","comm_11","comm_22","comm_24","comm_27","comm_28","comm_1","comm_5","comm_6","comm_14","comm_18","comm_19","comm_23","comm_15","comm_17","comm_21"],
      sizes: [56,24,22,21,20,15,11,10,8,8,7,6,6,5,5,5,5,5,5,4,4,4,4,4,4,4,2,2,2],
      E: [["comm_0","comm_8","comm_5","comm_4","comm_9","comm_16","comm_22","comm_1","comm_4","comm_7","comm_28","comm_26","comm_14","comm_26","comm_5","comm_4","comm_24","comm_1","comm_10","comm_26","comm_0","comm_8","comm_20","comm_7","comm_13","comm_24","comm_10","comm_8","comm_13","comm_10","comm_5","comm_26","comm_7","comm_6","comm_3","comm_8","comm_9","comm_16","comm_27","comm_8","comm_7","comm_11","comm_7","comm_2","comm_1","comm_14","comm_7","comm_7","comm_6"],["comm_3","comm_7","comm_0","comm_0","comm_0","comm_10","comm_10","comm_3","comm_9","comm_4","comm_10","comm_10","comm_27","comm_12","comm_3","comm_3","comm_25","comm_0","comm_12","comm_18","comm_9","comm_3","comm_0","comm_5","comm_12","comm_10","comm_11","comm_9","comm_10","comm_16","comm_20","comm_19","comm_3","comm_0","comm_0","comm_0","comm_3","comm_12","comm_10","comm_4","comm_20","comm_12","comm_9","comm_3","comm_2","comm_10","comm_8","comm_0","comm_3"],[9,4,1,6,1,5,4,2,4,1,6,5,1,2,1,6,1,2,6,1,2,5,2,2,1,5,4,1,6,1,2,1,4,1,3,5,1,2,2,1,1,1,1,2,2,3,1,3,1]] },
    { key: 'salon-os', n: 2655, files: 332, flows: 211, comms: 68,
      ids: ["comm_22","comm_34","comm_10","comm_36","comm_35","comm_37","comm_13","comm_19","comm_31","comm_44","comm_9","comm_63","comm_45","comm_46","comm_14","comm_20","comm_23","comm_27","comm_29","comm_32","comm_11","comm_12","comm_16","comm_21","comm_25","comm_30","comm_39","comm_47","comm_52","comm_59","comm_61","comm_62","comm_64","comm_26","comm_43","comm_48","comm_51","comm_53","comm_65","comm_8","comm_38","comm_40","comm_42","comm_54","comm_55","comm_56","comm_57","comm_58","comm_60","comm_3","comm_4","comm_6","comm_15","comm_18","comm_24","comm_28","comm_33","comm_41","comm_49","comm_50"],
      sizes: [164,134,94,29,19,17,12,10,9,9,8,8,7,7,6,6,6,6,6,6,5,5,5,5,5,5,5,5,5,5,5,5,5,4,4,4,4,4,4,3,3,3,3,3,3,3,3,3,3,2,2,2,2,2,2,2,2,2,2,2],
      E: [["comm_34","comm_37","comm_37","comm_13","comm_13","comm_9","comm_29","comm_32","comm_34","comm_34","comm_35","comm_32","comm_16","comm_34","comm_34","comm_36","comm_37","comm_13","comm_31","comm_59","comm_64","comm_64","comm_65","comm_22","comm_34","comm_34","comm_34","comm_10","comm_36","comm_35","comm_31","comm_45","comm_20","comm_20","comm_20","comm_34","comm_36","comm_37","comm_32","comm_65","comm_34","comm_35","comm_63","comm_23","comm_21","comm_61","comm_35","comm_62","comm_37","comm_19","comm_32","comm_12","comm_16","comm_30","comm_62","comm_22","comm_63","comm_29","comm_21","comm_12","comm_65","comm_22","comm_34","comm_34","comm_31","comm_23","comm_27","comm_27","comm_11","comm_35","comm_29","comm_25","comm_34","comm_13","comm_59","comm_34","comm_20","comm_36","comm_34","comm_34","comm_34","comm_27","comm_46","comm_25","comm_34","comm_26","comm_37","comm_30","comm_30","comm_43"],["comm_56","comm_23","comm_46","comm_16","comm_23","comm_10","comm_19","comm_23","comm_54","comm_9","comm_36","comm_19","comm_10","comm_42","comm_61","comm_22","comm_34","comm_34","comm_19","comm_22","comm_43","comm_22","comm_64","comm_9","comm_58","comm_40","comm_47","comm_9","comm_52","comm_22","comm_16","comm_22","comm_13","comm_22","comm_34","comm_49","comm_34","comm_22","comm_22","comm_22","comm_22","comm_23","comm_22","comm_22","comm_22","comm_22","comm_39","comm_34","comm_47","comm_10","comm_10","comm_10","comm_19","comm_34","comm_22","comm_23","comm_64","comm_10","comm_34","comm_9","comm_34","comm_34","comm_23","comm_46","comm_10","comm_10","comm_13","comm_22","comm_10","comm_34","comm_22","comm_10","comm_38","comm_22","comm_34","comm_51","comm_21","comm_23","comm_55","comm_53","comm_36","comm_34","comm_47","comm_19","comm_57","comm_22","comm_48","comm_13","comm_22","comm_22"],[2,1,1,1,1,4,1,2,2,1,2,1,2,1,2,9,30,2,3,6,1,3,1,1,1,1,1,1,3,9,1,5,1,2,3,1,21,1,1,2,83,3,10,5,1,3,2,1,2,4,2,2,1,2,4,1,1,1,2,1,1,11,11,3,2,1,1,2,2,33,1,1,2,3,2,1,1,2,1,1,9,2,1,1,1,1,2,1,3,1]] },
    { key: 'gcc-hiring', n: 1643, files: 182, flows: 134, comms: 52,
      ids: ["comm_8","comm_35","comm_5","comm_6","comm_45","comm_16","comm_50","comm_11","comm_38","comm_7","comm_10","comm_17","comm_33","comm_49","comm_46","comm_4","comm_9","comm_15","comm_31","comm_48","comm_18","comm_19","comm_20","comm_29","comm_14","comm_47","comm_3","comm_12","comm_13","comm_28","comm_32","comm_24","comm_26","comm_36","comm_40","comm_1","comm_22","comm_27","comm_30","comm_37","comm_41","comm_51","comm_0","comm_2","comm_43","comm_21","comm_23","comm_25"],
      sizes: [55,38,29,26,20,19,18,17,16,12,12,12,12,11,10,9,9,9,9,9,8,8,8,8,7,7,6,6,6,6,6,5,5,5,5,4,4,4,4,4,4,4,3,3,3,2,2,2],
      edges: "5>8:20,46>45:10,48>45:8,17>16:6,47>45:6,45>46:6,9>8:5,35>36:5,10>7:5,7>5:4,48>46:4,6>8:4,11>8:4,17>18:4,17>19:3,5>6:3,11>16:3,14>6:3,8>9:3,15>16:3,49>45:3,47>46:3,5>4:3,20>6:3,14>8:3,10>8:2,29>16:2,40>35:2,8>31:2,8>11:2,5>9:2,33>20:2,12>4:2,8>6:2,16>17:2,15>11:2,13>8:2,11>6:2,8>10:2,13>9:2,6>5:2,50>45:2,19>18:2,36>35:2" },
    { key: 'ai-shop', n: 3004, files: 276, flows: 114, comms: 81,
      ids: ["comm_70","comm_1","comm_3","comm_66","comm_16","comm_5","comm_21","comm_23","comm_9","comm_18","comm_29","comm_30","comm_58","comm_60","comm_0","comm_4","comm_14","comm_34","comm_35","comm_36","comm_41","comm_45","comm_65","comm_17","comm_20","comm_22","comm_24","comm_31","comm_37","comm_43","comm_53","comm_72","comm_10","comm_12","comm_13","comm_28","comm_32","comm_33","comm_51","comm_54","comm_2","comm_8","comm_11","comm_15","comm_19","comm_25","comm_26","comm_27","comm_38","comm_42","comm_44","comm_46","comm_47","comm_48","comm_49","comm_50","comm_68","comm_71","comm_73","comm_78"],
      sizes: [17,16,15,14,11,10,10,10,9,7,7,7,7,7,5,5,5,5,5,5,5,5,5,4,4,4,4,4,4,4,4,4,3,3,3,3,3,3,3,3,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
      E: [["comm_37","comm_16","comm_21","comm_29","comm_37","comm_18","comm_23","comm_20","comm_66","comm_22","comm_1","comm_20","comm_20","comm_66","comm_0","comm_37","comm_1","comm_16","comm_4","comm_3","comm_45","comm_29","comm_45","comm_60","comm_36","comm_72"],["comm_20","comm_5","comm_9","comm_21","comm_17","comm_17","comm_16","comm_4","comm_65","comm_4","comm_17","comm_72","comm_17","comm_70","comm_4","comm_5","comm_4","comm_23","comm_17","comm_5","comm_14","comm_9","comm_3","comm_58","comm_21","comm_1"],[1,1,1,1,1,2,2,1,1,1,1,1,1,2,1,1,1,1,2,1,1,1,1,1,1,1]] },
    { key: 'career-ai', n: 2276, files: 277, flows: 128, comms: 51,
      ids: ["comm_1","comm_11","comm_7","comm_16","comm_48","comm_8","comm_43","comm_18","comm_42","comm_33","comm_34","comm_3","comm_14","comm_19","comm_37","comm_45","comm_46","comm_2","comm_29","comm_31","comm_9","comm_15","comm_17","comm_20","comm_39","comm_40","comm_50","comm_4","comm_6","comm_10","comm_12","comm_13","comm_21","comm_23","comm_27","comm_28","comm_30","comm_32","comm_36","comm_38","comm_44","comm_47","comm_25","comm_5","comm_22","comm_24","comm_26","comm_35","comm_41","comm_49"],
      sizes: [63,51,41,40,36,33,16,13,13,11,10,9,9,9,8,8,8,7,7,6,5,5,5,5,5,5,5,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,3,2,2,2,2,2,2,2],
      E: [["comm_34","comm_19","comm_37","comm_29","comm_9","comm_11","comm_16","comm_18","comm_14","comm_37","comm_31","comm_17","comm_12","comm_13","comm_30","comm_38","comm_11","comm_11","comm_18","comm_29","comm_27","comm_16","comm_33","comm_46","comm_29","comm_10","comm_27","comm_11","comm_18","comm_45","comm_46","comm_31","comm_6","comm_36","comm_11","comm_7","comm_16","comm_33","comm_14","comm_14","comm_37","comm_46","comm_9","comm_15","comm_39","comm_50","comm_10","comm_12","comm_13","comm_30","comm_32","comm_11","comm_16","comm_16","comm_34","comm_45","comm_46","comm_31","comm_15","comm_39","comm_10","comm_23","comm_30","comm_47","comm_33","comm_45","comm_38","comm_11","comm_18","comm_1","comm_11","comm_11","comm_45","comm_17","comm_23","comm_38","comm_11","comm_16","comm_18","comm_19","comm_37","comm_31","comm_17","comm_40","comm_10","comm_12","comm_13","comm_32","comm_42","comm_33","comm_14","comm_46","comm_50","comm_13","comm_38","comm_44","comm_11","comm_7","comm_16","comm_18","comm_39","comm_30","comm_7","comm_16","comm_34","comm_45","comm_9","comm_7","comm_7","comm_42","comm_34","comm_14","comm_46","comm_9","comm_39","comm_36","comm_36","comm_16","comm_34","comm_14","comm_45","comm_15","comm_40","comm_4","comm_23","comm_36","comm_7","comm_7","comm_16","comm_34","comm_40","comm_27","comm_42","comm_19","comm_37","comm_12","comm_32","comm_7","comm_3","comm_19","comm_37","comm_27"],["comm_45","comm_16","comm_16","comm_11","comm_8","comm_19","comm_45","comm_11","comm_36","comm_7","comm_11","comm_11","comm_7","comm_7","comm_8","comm_18","comm_46","comm_16","comm_16","comm_7","comm_18","comm_1","comm_11","comm_11","comm_18","comm_18","comm_7","comm_1","comm_1","comm_46","comm_45","comm_18","comm_1","comm_11","comm_45","comm_48","comm_11","comm_18","comm_18","comm_1","comm_8","comm_18","comm_16","comm_11","comm_7","comm_48","comm_11","comm_8","comm_8","comm_7","comm_8","comm_8","comm_34","comm_7","comm_16","comm_18","comm_37","comm_8","comm_7","comm_11","comm_7","comm_8","comm_11","comm_18","comm_7","comm_11","comm_8","comm_48","comm_48","comm_7","comm_3","comm_18","comm_8","comm_18","comm_18","comm_11","comm_7","comm_8","comm_7","comm_11","comm_11","comm_7","comm_7","comm_8","comm_8","comm_11","comm_11","comm_11","comm_44","comm_8","comm_47","comm_8","comm_7","comm_18","comm_7","comm_43","comm_14","comm_16","comm_37","comm_14","comm_18","comm_18","comm_37","comm_46","comm_7","comm_48","comm_11","comm_18","comm_1","comm_7","comm_11","comm_48","comm_48","comm_7","comm_16","comm_18","comm_1","comm_18","comm_48","comm_11","comm_34","comm_18","comm_18","comm_1","comm_27","comm_7","comm_28","comm_11","comm_48","comm_18","comm_48","comm_8","comm_43","comm_18","comm_18","comm_18","comm_18","comm_8","comm_1","comm_48","comm_48","comm_11"],[1,4,5,1,1,4,3,5,1,7,3,1,1,1,3,1,1,2,2,1,1,1,1,3,1,1,2,9,2,5,2,1,3,3,1,9,23,1,3,3,1,2,5,3,3,3,3,1,1,1,1,9,3,20,5,2,1,1,3,3,3,1,2,1,1,3,3,3,1,1,8,19,1,1,1,4,19,5,3,4,5,4,1,1,1,3,3,1,4,1,1,1,1,1,1,1,1,10,1,1,1,1,1,5,3,4,3,14,1,2,3,4,5,1,5,1,1,9,2,2,3,1,1,2,1,2,1,30,12,1,1,1,16,3,1,1,1,7,1,4,1,4]] },
    { key: 'this-site', n: 1015, files: 131, flows: 80, comms: 43,
      ids: ["comm_3","comm_26","comm_2","comm_8","comm_12","comm_15","comm_37","comm_6","comm_21","comm_27","comm_34","comm_22","comm_39","comm_0","comm_4","comm_11","comm_20","comm_23","comm_29","comm_38","comm_14","comm_17","comm_40","comm_9","comm_10","comm_13","comm_16","comm_19","comm_24","comm_28","comm_30","comm_1","comm_5","comm_18","comm_25","comm_31","comm_32","comm_36","comm_41","comm_42","comm_33","comm_7","comm_35"],
      sizes: [30,24,20,16,16,15,12,9,9,9,9,8,8,7,7,7,7,7,7,7,6,6,6,5,5,5,5,5,5,5,5,4,4,4,4,4,4,4,4,4,3,2,2],
      E: [["comm_8","comm_4","comm_4","comm_17","comm_18","comm_18","comm_31","comm_8","comm_8","comm_27","comm_23","comm_17","comm_10","comm_19","comm_5","comm_31","comm_42","comm_12","comm_39","comm_11","comm_19","comm_31","comm_3","comm_12","comm_20","comm_23","comm_19","comm_19","comm_19","comm_26","comm_27","comm_0","comm_1","comm_5","comm_8","comm_27","comm_39","comm_39","comm_4","comm_1","comm_6","comm_14","comm_10","comm_5","comm_41","comm_4","comm_14","comm_40","comm_13","comm_24","comm_41","comm_3","comm_26","comm_26","comm_8","comm_12","comm_37","comm_34","comm_39","comm_4","comm_19","comm_19","comm_24","comm_28","comm_5","comm_2","comm_21","comm_22","comm_22","comm_22","comm_39","comm_4","comm_4","comm_4","comm_10","comm_28","comm_26","comm_15","comm_22","comm_39","comm_4","comm_4","comm_11","comm_10","comm_16","comm_18","comm_18","comm_39","comm_20","comm_14","comm_24","comm_11","comm_9","comm_24","comm_28","comm_15","comm_20","comm_20","comm_16","comm_1","comm_11","comm_17","comm_10","comm_5","comm_18","comm_18","comm_22","comm_4","comm_4","comm_10","comm_10","comm_16","comm_8","comm_15","comm_9","comm_2","comm_12","comm_27","comm_19"],["comm_26","comm_10","comm_8","comm_15","comm_15","comm_24","comm_15","comm_15","comm_24","comm_12","comm_26","comm_26","comm_8","comm_28","comm_8","comm_26","comm_0","comm_26","comm_40","comm_28","comm_26","comm_32","comm_2","comm_15","comm_22","comm_21","comm_15","comm_24","comm_41","comm_12","comm_26","comm_42","comm_20","comm_3","comm_12","comm_15","comm_12","comm_36","comm_3","comm_42","comm_1","comm_15","comm_12","comm_12","comm_26","comm_12","comm_26","comm_37","comm_12","comm_20","comm_15","comm_6","comm_15","comm_41","comm_9","comm_8","comm_40","comm_15","comm_26","comm_31","comm_8","comm_5","comm_12","comm_26","comm_2","comm_42","comm_26","comm_21","comm_20","comm_23","comm_15","comm_39","comm_28","comm_2","comm_20","comm_15","comm_31","comm_26","comm_26","comm_28","comm_15","comm_41","comm_8","comm_26","comm_26","comm_8","comm_5","comm_37","comm_26","comm_17","comm_15","comm_27","comm_3","comm_26","comm_12","comm_12","comm_21","comm_23","comm_12","comm_6","comm_12","comm_12","comm_4","comm_4","comm_12","comm_3","comm_24","comm_26","comm_34","comm_15","comm_24","comm_15","comm_4","comm_30","comm_12","comm_3","comm_3","comm_28","comm_12"],[2,1,1,5,1,1,1,1,2,1,1,3,5,1,1,2,1,1,1,1,1,1,2,1,1,1,1,1,1,3,3,1,1,2,3,1,1,1,2,2,1,4,2,1,3,1,2,5,1,1,1,4,6,1,2,2,2,1,3,1,5,2,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,8,1,1,1,1,2,1,4,4,2,1,2,2,1,1,3,1,2,4,1,1,1,1,1,2,2,2,2,2,1,2,1,1,1,4,2,1,2,14,2,1,2]] },
    { key: 'legal-tech', n: 103253, dots: 15000, files: 5811, flows: 1079, comms: 3059,
      sizes: [405,313,174,134,110,83,79,67,62,61,59,45,41,33,31,31,31,31,30,29,28,28,28,27,27,26,26,25,25,24,24,23,23,22,22,22,21,21,21,21,21,20,20,20,20,20,19,19,19,19,18,18,18,18,17,17,17,17,17,16,16,16,16,16,15,15,15,15,15,15,15,15,15,14,14,14,14,14,14,14,14,14,14,14,14,13,13,13,13,13,13,13,13,13,13,13,13,12,12,12,12,12,12,12,12,12,12,12,12,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,11,10,10,10,10,10,10] }
  ];

  /* ---------- helpers ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

  function edgesOf(p) {
    if (!p.ids) return [];
    const idx = {}; p.ids.forEach((id, i) => { idx[id] = i; });
    let raw = [];
    if (p.E) { const [s, t, w] = p.E; const n = Math.min(s.length, t.length, w.length); for (let i = 0; i < n; i++) raw.push([s[i], t[i], w[i]]); }
    else if (p.edges) raw = p.edges.split(',').map(e => { const [a, rest] = e.split('>'); const [b, w] = rest.split(':'); return ['comm_' + a, 'comm_' + b, +w]; });
    const m = new Map();
    for (const [a, b, w] of raw) { const i = idx[a], j = idx[b]; if (i === undefined || j === undefined || i === j) continue; const k = i < j ? i + '_' + j : j + '_' + i; m.set(k, (m.get(k) || 0) + w); }
    return [...m.entries()].map(([k, w]) => { const [i, j] = k.split('_').map(Number); return [i, j, w]; });
  }

  function layout(p, seed) {
    const k = p.sizes.length, edges = edgesOf(p), Cs = [];
    for (let i = 0; i < k; i++) { const y = 1 - (i / Math.max(1, k - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.399963 + seed;
      Cs.push({ x: Math.cos(th) * rad * .8, y: y * .75, z: Math.sin(th) * rad * .8, m: Math.cbrt(p.sizes[i]), vx: 0, vy: 0, vz: 0 }); }
    const IT = k > 100 ? 90 : 220;
    for (let it = 0; it < IT; it++) {
      const cool = 1 - it / IT;
      for (let i = 0; i < k; i++) { const a = Cs[i]; let fx = 0, fy = 0, fz = 0;
        for (let j = 0; j < k; j++) { if (i === j) continue; const b = Cs[j]; const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, d2 = dx * dx + dy * dy + dz * dz + 1e-3; const f = 0.0022 * a.m * b.m / d2 / Math.max(1, k / 40); fx += dx * f; fy += dy * f; fz += dz * f; }
        fx -= a.x * .06; fy -= a.y * .08; fz -= a.z * .06;
        a.vx = a.vx * .6 + fx * cool; a.vy = a.vy * .6 + fy * cool; a.vz = a.vz * .6 + fz * cool; }
      for (const [s, t, w] of edges) { const a = Cs[s], b = Cs[t]; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, f = 0.018 * Math.min(w, 8) * cool; a.vx += dx * f; a.vy += dy * f; a.vz += dz * f; b.vx -= dx * f; b.vy -= dy * f; b.vz -= dz * f; }
      for (const c of Cs) { c.x += c.vx; c.y += c.vy; c.z += c.vz; }
    }
    let maxr = 1e-6; for (const c of Cs) maxr = Math.max(maxr, Math.hypot(c.x, c.y * 1.4, c.z));
    for (const c of Cs) { c.x /= maxr * 1.05; c.y /= maxr * 1.05; c.z /= maxr * 1.05; }
    return { Cs, edges };
  }

  // Parts with no link get a dashed one to their nearest linked part (or, when nothing is linked,
  // to the nearest bigger part), so no cluster floats alone. Capped so big galaxies stay clean.
  function faintLinks(Cs, edges, sizes) {
    const deg = new Array(Cs.length).fill(0); for (const [a, b] of edges) { deg[a]++; deg[b]++; }
    const anyLinked = deg.some(d => d > 0), out = [];
    const lone = Cs.map((_, i) => i).filter(i => deg[i] === 0).sort((a, b) => sizes[b] - sizes[a]).slice(0, 70);
    for (const i of lone) {
      let best = -1, bd = 1e9;
      for (let j = 0; j < Cs.length; j++) {
        if (j === i) continue;
        if (anyLinked ? deg[j] === 0 : !(sizes[j] > sizes[i] || (sizes[j] === sizes[i] && j < i))) continue;
        const d = (Cs[i].x - Cs[j].x) ** 2 + (Cs[i].y - Cs[j].y) ** 2 + (Cs[i].z - Cs[j].z) ** 2;
        if (d < bd) { bd = d; best = j; }
      }
      if (best >= 0) out.push([i, best]);
    }
    return out;
  }

  function makeShape(N, real, fill, lines, gainBase, floor) {
    const pos = new Float32Array(N * 3), br = new Float32Array(N);
    fill(pos, br);
    const gain = Math.max(floor || 0, Math.min(1, Math.sqrt((gainBase || 2200) / Math.max(1, real))));
    return { pos, br, lines: lines || [], gain, real };
  }

  function projectShape(i, N) {
    const p = PROJECTS[i], r = rng(i * 977 + 13), { Cs, edges } = layout(p, i);
    const real = Math.min(p.dots || p.n, N), big = p.n > 20000, fy = big ? .32 : 1;
    if (big) for (const c of Cs) { c.y *= fy; const k = 1.15; c.x *= k; c.z *= k; }
    return makeShape(N, real, (pos, br) => {
      let w = 0;
      for (let c = 0; c < Cs.length && w < real; c++, w++) { pos[w * 3] = Cs[c].x; pos[w * 3 + 1] = Cs[c].y; pos[w * 3 + 2] = Cs[c].z; br[w] = 2.4; }
      for (let c = 0; c < Cs.length && w < real; c++) { const C0 = Cs[c], s = p.sizes[c], sig = .02 + .011 * Math.cbrt(s);
        for (let m = 0; m < s && w < real; m++, w++) { pos[w * 3] = C0.x + gauss(r) * sig; pos[w * 3 + 1] = C0.y + gauss(r) * sig * fy; pos[w * 3 + 2] = C0.z + gauss(r) * sig; br[w] = 1; } }
      while (w < real) { const C0 = Cs[(r() * Cs.length) | 0];
        if (r() < .55) { const sig = .08 + r() * .12; pos[w * 3] = C0.x * 1.05 + gauss(r) * sig; pos[w * 3 + 1] = C0.y + gauss(r) * sig * .7 * fy; pos[w * 3 + 2] = C0.z * 1.05 + gauss(r) * sig; }
        else { const arm = big ? Math.floor(r() * 3) : 0, rad = .45 + Math.pow(r(), .6) * (big ? 1.0 : .72), a = big ? arm * 2.094 + rad * 2.6 + gauss(r) * .35 : r() * 6.2832; pos[w * 3] = Math.cos(a) * rad; pos[w * 3 + 1] = gauss(r) * .04; pos[w * 3 + 2] = Math.sin(a) * rad; }
        br[w] = .32 + r() * .26; w++; }
      for (let k = w; k < N; k++) { pos[k * 3] = gauss(r) * .02; pos[k * 3 + 1] = gauss(r) * .02; pos[k * 3 + 2] = gauss(r) * .02; br[k] = 0; }
    }, edges.map(([a, b, ww]) => [Cs[a], Cs[b], ww]).concat(faintLinks(Cs, edges, p.sizes).map(([a, b]) => [Cs[a], Cs[b], 1, true])), 2200, big ? .8 : 0);
  }

  function dustShape(N, count) {
    const r = rng(4242), real = Math.min(N, count);
    return makeShape(N, real, (pos, br) => {
      for (let k = 0; k < N; k++) {
        if (k < real) { const a = r() * 6.2832, rad = .9 + r() * 1.6; pos[k * 3] = Math.cos(a) * rad; pos[k * 3 + 1] = gauss(r) * .55; pos[k * 3 + 2] = Math.sin(a) * rad * .6; br[k] = .25 + r() * .4; }
        else { pos[k * 3] = 0; pos[k * 3 + 1] = 0; pos[k * 3 + 2] = 0; br[k] = 0; }
      }
    }, [], 1200);
  }

  function wordShape(N, text, font) {
    const W = 1600, H = 560, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = font || '900 380px Alexandria'; g.fillText(text, W / 2, H / 2 + 20);
    const d = g.getImageData(0, 0, W, H).data, pts = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 140) pts.push(x, y);
    const r = rng(99), S = Math.max(1, pts.length / 2), sc = 1.75 / (W / 2);
    return makeShape(N, N, (pos, br) => {
      for (let k = 0; k < N; k++) { const s = (S > N ? Math.floor(k * S / N) : k % S) * 2; pos[k * 3] = (pts[s] - W / 2) * sc + gauss(r) * .004; pos[k * 3 + 1] = -(pts[s + 1] - H / 2) * sc + gauss(r) * .004; pos[k * 3 + 2] = gauss(r) * .025; br[k] = .55 + r() * .45; }
    }, [], Math.min(N, 9000) * 0.35, .95);
  }

  /* ---------- WebGL field ---------- */
  function createField(canvas, opts) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false });
    if (!gl) return null;
    const N = opts.maxPoints;
    const vs = `
      attribute vec3 aFrom; attribute vec3 aTo; attribute float aBf; attribute float aBt; attribute float aSeed;
      uniform float uMix; uniform float uTime; uniform mat3 uRot; uniform float uScale; uniform float uAspect; uniform float uPx; uniform vec2 uOff; uniform float uGf; uniform float uGt;
      varying float vB;
      void main(){
        float d = clamp(uMix*1.6 - aSeed*0.6, 0.0, 1.0); d = d*d*(3.0-2.0*d);
        float b = mix(aBf, aBt, d);
        if (b < 0.002) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; vB = 0.0; return; }
        vec3 p = mix(aFrom, aTo, d);
        float sw = sin(d*3.14159);
        p += sw * vec3((aSeed-0.5)*0.5, (fract(aSeed*7.13)-0.5)*0.35, (fract(aSeed*3.7)-0.5)*0.5);
        p += 0.005*vec3(sin(uTime*0.7+aSeed*40.0), cos(uTime*0.6+aSeed*31.0), sin(uTime*0.5+aSeed*17.0));
        p = uRot * p;
        float z = p.z + 2.6;
        vec2 xy = p.xy * uScale / z * 2.6;
        gl_Position = vec4(xy.x / uAspect + uOff.x, xy.y + uOff.y, 0.0, 1.0);
        float g = mix(uGf, uGt, d);
        vB = b * g * (0.55 + 0.45*clamp(1.4 - z*0.45, 0.0, 1.0));
        gl_PointSize = uPx * (0.8 + min(b, 2.6)*1.45) * (3.0 / z);
      }`;
    const fs = `
      precision mediump float; varying float vB; uniform vec3 uCol; uniform vec3 uHot;
      void main(){
        vec2 q = gl_PointCoord - 0.5; float r = length(q);
        float a = smoothstep(0.5, 0.0, r);
        if (a <= 0.0) discard;
        vec3 col = mix(uCol, uHot, smoothstep(0.7, 1.0, vB));
        gl_FragColor = vec4(col * a * vB, 1.0);
      }`;
    function sh(t, s) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; }
    function prog(v, f) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); return p; }
    const pr = prog(vs, fs);
    const lp = prog(`attribute vec3 aP; attribute float aA; uniform mat3 uRot; uniform float uScale; uniform float uAspect; uniform vec2 uOff; varying float vA;
      void main(){ vec3 p = uRot*aP; float z = p.z + 2.6; vec2 xy = p.xy*uScale/z*2.6; gl_Position = vec4(xy.x/uAspect + uOff.x, xy.y + uOff.y, 0.0, 1.0); vA = aA; }`,
      `precision mediump float; varying float vA; uniform vec3 uCol; uniform float uL; void main(){ gl_FragColor = vec4(uCol*vA*uL, 1.0); }`);

    const bFrom = gl.createBuffer(), bTo = gl.createBuffer(), bBf = gl.createBuffer(), bBt = gl.createBuffer(), bSeed = gl.createBuffer(), bLine = gl.createBuffer();
    const seeds = new Float32Array(N); for (let i = 0; i < N; i++) seeds[i] = Math.random();
    gl.bindBuffer(gl.ARRAY_BUFFER, bSeed); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    [bFrom, bTo].forEach(b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, N * 12, gl.DYNAMIC_DRAW); });
    [bBf, bBt].forEach(b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, N * 4, gl.DYNAMIC_DRAW); });
    const U = {}; ['uMix','uTime','uRot','uScale','uAspect','uPx','uOff','uGf','uGt','uCol','uHot'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
    const LU = {}; ['uRot','uScale','uAspect','uOff','uCol','uL'].forEach(n => LU[n] = gl.getUniformLocation(lp, n));
    const A = {}; ['aFrom','aTo','aBf','aBt','aSeed'].forEach(n => A[n] = gl.getAttribLocation(pr, n));
    const LA = { aP: gl.getAttribLocation(lp, 'aP'), aA: gl.getAttribLocation(lp, 'aA') };

    const shapes = [];
    let from = -1, to = -1, lineCount = 0, lineOwner = -1;
    const state = { mix: 0, rotX: -0.3, rotY: 0, offX: 0, offY: 0, scale: 0.78, lineAlpha: 1, px: opts.px || 1.6 };

    function setPair(a, b) {
      if (a === from && b === to) return;
      const S = shapes[a], T = shapes[b];
      gl.bindBuffer(gl.ARRAY_BUFFER, bFrom); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, bTo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, T.pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, bBf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.br);
      gl.bindBuffer(gl.ARRAY_BUFFER, bBt); gl.bufferSubData(gl.ARRAY_BUFFER, 0, T.br);
      from = a; to = b;
    }
    function useLines(i) {
      if (i === lineOwner) return; lineOwner = i;
      const arr = [];
      for (const [a, b, w, dashed] of shapes[i].lines) {
        if (dashed) { const al = .4, D = 13; // dashes: every other slice of the segment
          for (let k = 0; k < D; k += 2) { const t0 = k / D, t1 = (k + 1) / D;
            arr.push(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0, a.z + (b.z - a.z) * t0, al, a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1, a.z + (b.z - a.z) * t1, al); }
          continue; }
        const al = Math.min(1, .4 + w * .12); arr.push(a.x, a.y, a.z, al, b.x, b.y, b.z, al); }
      lineCount = arr.length / 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, bLine); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr.length ? arr : [0, 0, 0, 0]), gl.DYNAMIC_DRAW);
    }
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
      const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
    }
    function rot(ax, ay) { const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay); return new Float32Array([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]); }
    function draw(t) {
      resize();
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (from < 0) return;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const aspect = canvas.width / canvas.height, R = rot(state.rotX, state.rotY);
      const sc = state.scale * (aspect < 1 ? Math.max(.62, aspect * 1.25) : 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const owner = state.mix < .5 ? from : to; useLines(owner);
      const la = state.lineAlpha * Math.pow(Math.abs(state.mix - .5) * 2, 3);
      if (lineCount && la > .01) {
        gl.useProgram(lp); gl.bindBuffer(gl.ARRAY_BUFFER, bLine);
        gl.enableVertexAttribArray(LA.aP); gl.vertexAttribPointer(LA.aP, 3, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(LA.aA); gl.vertexAttribPointer(LA.aA, 1, gl.FLOAT, false, 16, 12);
        gl.uniformMatrix3fv(LU.uRot, false, R); gl.uniform1f(LU.uScale, sc); gl.uniform1f(LU.uAspect, aspect); gl.uniform2f(LU.uOff, state.offX, state.offY);
        gl.uniform3f(LU.uCol, 1.0, .5, .25); gl.uniform1f(LU.uL, .85 * la);
        gl.drawArrays(gl.LINES, 0, lineCount);
        gl.disableVertexAttribArray(LA.aP); gl.disableVertexAttribArray(LA.aA);
      }
      gl.useProgram(pr);
      const bind = (b, l, size) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
      bind(bFrom, A.aFrom, 3); bind(bTo, A.aTo, 3); bind(bBf, A.aBf, 1); bind(bBt, A.aBt, 1); bind(bSeed, A.aSeed, 1);
      gl.uniform1f(U.uMix, state.mix); gl.uniform1f(U.uTime, t * .001);
      gl.uniformMatrix3fv(U.uRot, false, R); gl.uniform1f(U.uScale, sc); gl.uniform1f(U.uAspect, aspect); gl.uniform2f(U.uOff, state.offX, state.offY);
      gl.uniform1f(U.uPx, dpr * state.px); gl.uniform1f(U.uGf, shapes[from].gain); gl.uniform1f(U.uGt, shapes[to].gain);
      gl.uniform3f(U.uCol, 1.0, .36, .12); gl.uniform3f(U.uHot, 1.0, .88, .7);
      gl.drawArrays(gl.POINTS, 0, N);
    }
    return {
      state, draw, setPair, shapes, N,
      addProject(i) { shapes.push(projectShape(i, N)); return shapes.length - 1; },
      addDust(count) { shapes.push(dustShape(N, count)); return shapes.length - 1; },
      addWord(text, font) { shapes.push(wordShape(N, text, font)); return shapes.length - 1; }
    };
  }

  window.CONSTELLATION = { PROJECTS, createField };
})();

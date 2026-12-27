-- MySQL dump 10.13  Distrib 8.4.11, for Win64 (x86_64)
--
-- Host: localhost    Database: tyre_erp
-- ------------------------------------------------------
-- Server version	8.4.11

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `inventory_products`
--

DROP TABLE IF EXISTS `inventory_products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_products` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `sku` varchar(80) NOT NULL,
  `name` varchar(300) NOT NULL,
  `description` text,
  `regular_price` decimal(14,2) NOT NULL DEFAULT '0.00',
  `currency` varchar(3) NOT NULL DEFAULT 'USD',
  `brand` varchar(150) DEFAULT NULL,
  `category` varchar(150) DEFAULT NULL,
  `tags` json NOT NULL DEFAULT (json_array()),
  `image_url` text,
  `attributes` json NOT NULL DEFAULT (json_object()),
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint DEFAULT NULL,
  `updated_by` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `barcode` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inventory_products_barcode` (`barcode`),
  KEY `idx_inventory_products_brand` (`brand`),
  KEY `idx_inventory_products_category` (`category`),
  KEY `idx_inventory_products_name` (`name`),
  KEY `inventory_products_created_by_fkey` (`created_by`),
  KEY `inventory_products_updated_by_fkey` (`updated_by`),
  CONSTRAINT `inventory_products_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_products_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_products_attributes_check` CHECK ((json_type(`attributes`) = _utf8mb4'OBJECT')),
  CONSTRAINT `inventory_products_currency_check` CHECK (regexp_like(`currency`,_utf8mb4'^[A-Z]{3}$')),
  CONSTRAINT `inventory_products_name_not_empty` CHECK ((char_length(trim(`name`)) > 0)),
  CONSTRAINT `inventory_products_regular_price_check` CHECK ((`regular_price` >= 0)),
  CONSTRAINT `inventory_products_sku_not_empty` CHECK ((char_length(trim(`sku`)) > 0))
) ENGINE=InnoDB AUTO_INCREMENT=176 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_products`
--

LOCK TABLES `inventory_products` WRITE;
/*!40000 ALTER TABLE `inventory_products` DISABLE KEYS */;
INSERT INTO `inventory_products` VALUES (1,'1200048873','175/60R15 ARMSTRONG BLU-TRAC PC 81H M+S 700-A-A 85K+ ROAD HAZARD','175/60R15 ARMSTRONG BLU-TRAC PC 81H M+S 700-A-A 85K+ ROAD HAZARD',64.31,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"31X10.50R15LT\", \"Models\": \"BLU-TRAC TRU-TRAC BLU-TRAC\", \"Season\": \"All Season All Season All Season\", \"Traction\": \"A\", \"Load Index\": \"81\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A Temperature Temperature A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Passenger All Terrain Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(2,'1200056567','31X10.50R15LT ARMSTRONG TRU-TRAC A/T M+S 109S 60K+ ROAD HAZARD','31X10.50R15LT ARMSTRONG TRU-TRAC A/T M+S 109S 60K+ ROAD HAZARD',129.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"195/60R15\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Load Index\": \"109\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"S\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(3,'1200043037','195/60R15 ARMSTRONG BLU-TRAC PC 88H 700-A-A 85K+ROAD HAZARD','195/60R15 ARMSTRONG BLU-TRAC PC 88H 700-A-A 85K+ROAD HAZARD',89.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"185/65R15\", \"Traction\": \"A\", \"Load Index\": \"88\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Speed Rating\": \"H\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(4,'1200046636','185/65R15 ARMSTRONG BLU-TRAC PC 88H 700-A-A 85K+ ROAD HAZARD','185/65R15 ARMSTRONG BLU-TRAC PC 88H 700-A-A 85K+ ROAD HAZARD',89.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"215/40R17\", \"Traction\": \"A\", \"Load Index\": \"88\", \"Road-Hazard\": \"Yes\", \"Speed Rating\": \"H\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(5,'1200048870','215/40R17 ARMSTRONG BLU-TRAC HP 87W XL 340-A-A 45K+ ROAD HAZARD','215/40R17 ARMSTRONG BLU-TRAC HP 87W XL 340-A-A 45K+ ROAD HAZARD',79.57,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(6,'1200046727','205/45R17 ARMSTRONG BLU-TRAC HP 88W M+S 340-A-A 45K+ ROAD HAZARD','205/45R17 ARMSTRONG BLU-TRAC HP 88W M+S 340-A-A 45K+ ROAD HAZARD',75.42,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(7,'1200043045','205/60R16 ARMSTRONG BLU-TRAC PC 92V 700-A-A 85K+ROAD HAZARD','205/60R16 ARMSTRONG BLU-TRAC PC 92V 700-A-A 85K+ROAD HAZARD',77.05,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"235/40R18\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"92\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(8,'1200046730','235/40R18 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ROAD HAZARD','235/40R18 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ROAD HAZARD',87.52,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(9,'1200046642','245/40R17 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ ROAD HAZARD','245/40R17 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ ROAD HAZARD',87.33,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(10,'1200043058','215/70R15 ARMSTRONG BLU-TRAC PC 98H 700-A-A 85K+ROAD HAZARD','215/70R15 ARMSTRONG BLU-TRAC PC 98H 700-A-A 85K+ROAD HAZARD',80.29,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"235/35R19\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"98\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(11,'1200046744','235/35R19 ARMSTRONG BLU-TRAC HP 91W XL M+S 340-A-A 45K+ROAD HAZARD','235/35R19 ARMSTRONG BLU-TRAC HP 91W XL M+S 340-A-A 45K+ROAD HAZARD',120.31,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(12,'1200043109','245/40R18 ARMSTRONG BLU-TRAC HP 97W XL 340-A-A 45K+ ROAD HAZARD','245/40R18 ARMSTRONG BLU-TRAC HP 97W XL 340-A-A 45K+ ROAD HAZARD',92.37,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(13,'1200046714','225/45R19 ARMSTRONG BLU-TRAC SU 96W XL M+S 440-A-A 65K+ ROAD HAZARD','225/45R19 ARMSTRONG BLU-TRAC SU 96W XL M+S 440-A-A 65K+ ROAD HAZARD',109.10,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"255/35R18\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"96\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"W\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(14,'1200046738','255/35R18 ARMSTRONG BLU-TRAC HP 94W XL M+S 340-A-A 45K+ROAD HAZARD','255/35R18 ARMSTRONG BLU-TRAC HP 94W XL M+S 340-A-A 45K+ROAD HAZARD',107.57,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(15,'1200046733','225/60R18 ARMSTRONG BLU-TRAC HP 100H M+S 340-A-A 45K+ROAD HAZARD','225/60R18 ARMSTRONG BLU-TRAC HP 100H M+S 340-A-A 45K+ROAD HAZARD',101.95,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(16,'1200046712','275/40R20 ARMSTRONG TRU-TRAC SU 106Y XL M+S 440-A-A 65K+ ROAD HAZARD','275/40R20 ARMSTRONG TRU-TRAC SU 106Y XL M+S 440-A-A 65K+ ROAD HAZARD',117.44,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"265/50R20\", \"Models\": \"TRU-TRAC TRU-TRAC TRU-TRAC\", \"Season\": \"All Season All Season All Season\", \"Traction\": \"A\", \"Load Index\": \"106\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"Y\", \"Vehicle Type\": \"Sports Utility Sports Utility Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(17,'1200046716','265/50R20 ARMSTRONG TRU-TRAC SU 111V XL M+S 440-A-A 65K+ROAD HAZARD','265/50R20 ARMSTRONG TRU-TRAC SU 111V XL M+S 440-A-A 65K+ROAD HAZARD',127.29,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"265/60R18\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"111\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(18,'1200043072','265/60R18 ARMSTRONG TRU-TRAC SU 114V XL M+S 440-A-A 65K+ ROAD HAZARD','265/60R18 ARMSTRONG TRU-TRAC SU 114V XL M+S 440-A-A 65K+ ROAD HAZARD',129.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"275/55R20\", \"Traction\": \"A\", \"Load Index\": \"114\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(19,'1200043075','275/55R20 ARMSTRONG TRU-TRAC SU 117V XL M+S 440-A-A 65K+ ROAD HAZARD','275/55R20 ARMSTRONG TRU-TRAC SU 117V XL M+S 440-A-A 65K+ ROAD HAZARD',139.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"275/55R20\", \"Traction\": \"A\", \"Load Index\": \"117\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(20,'1200046663','275/55R20 ARMSTRONG TRU-TRAC H/T 117H XL M+S 440-A-A 65K + ROAD HAZARD','275/55R20 ARMSTRONG TRU-TRAC H/T 117H XL M+S 440-A-A 65K + ROAD HAZARD                 ARMSTRONG      Tire',129.04,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 65K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(21,'1200046666','LT245/75R16 ARMSTRONG TRU-TRAC H/T 120/116S 10PLY 65K+ ROAD HAZARD','LT245/75R16 ARMSTRONG TRU-TRAC H/T 120/116S 10PLY 65K+ ROAD HAZARD',124.30,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"LT285/70R17\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Load Index\": \"120\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating S\", \"Vehicle Type\": \"Highway Terrain\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(22,'1200046658','LT285/70R17 ARMSTRONG TRU-TRAC A/T 121/118S 10PLY M+S 60K+ ROAD HAZARD','LT285/70R17 ARMSTRONG TRU-TRAC A/T 121/118S 10PLY M+S 60K+ ROAD HAZARD               ARMSTRONG      Tire',197.59,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models Models\", \"Models\": \"Load Index Load Index\", \"Season\": \"Vehicle Type Vehicle Type\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"Temperature A\", \"Vehicle Type\": \"Size Size\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(23,'1200046702','LT305/55R20 ARMSTRONG TRU-TRAC A/T 121/118S 10PLY 560-A-B 60K+ ROAD HAZAR','LT305/55R20 ARMSTRONG TRU-TRAC A/T 121/118S 10PLY 560-A-B 60K+ ROAD HAZARD       ARMSTRONG      Tire',192.86,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Traction\": \"B\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(24,'1200046700','LT315/75R16 ARMSTRONG TRU-TRAC A/T 127/124R 10PLY 560-A-B 60K+ ROAD HAZAR','LT315/75R16 ARMSTRONG TRU-TRAC A/T 127/124R 10PLY 560-A-B 60K+ ROAD HAZARD       ARMSTRONG      Tire',185.51,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Traction\": \"B\", \"Road-Hazard\": \"Yes\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(25,'1200043043','195/70R14 ARMSTRONG BLU-TRAC PC 95H XL 700-A-A 85K+ ROAD HAZARD','195/70R14 ARMSTRONG BLU-TRAC PC 95H XL 700-A-A 85K+ ROAD HAZARD',68.47,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"185/70R14\", \"Models\": \"BLU-TRAC BLU-TRAC BLU-TRAC BLU-TRAC\", \"Season\": \"All Season All Season All Season All Season\", \"Traction\": \"A\", \"Load Index\": \"95\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Passenger Passenger Passenger Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(26,'1200043036','185/70R14 ARMSTRONG BLU-TRAC PC 88H 700-A-A 85K+ ROAD HAZARD','185/70R14 ARMSTRONG BLU-TRAC PC 88H 700-A-A 85K+ ROAD HAZARD',65.37,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"175/65R15\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"88\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(27,'1200046720','175/65R15 ARMSTRONG BLU-TRAC PC 84H 700-A-A 85K+ ROAD HAZARD','175/65R15 ARMSTRONG BLU-TRAC PC 84H 700-A-A 85K+ ROAD HAZARD',65.80,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"195/65R15\", \"Traction\": \"A\", \"Load Index\": \"84\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(28,'1200043040','195/65R15 ARMSTRONG BLU-TRAC PC 95H XL 700-A-A 85K+ ROAD HAZARD','195/65R15 ARMSTRONG BLU-TRAC PC 95H XL 700-A-A 85K+ ROAD HAZARD',68.53,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"205/65R15\", \"Traction\": \"A\", \"Load Index\": \"95\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(29,'1200043047','205/65R15 ARMSTRONG BLU-TRAC PC 99H XL 700-A-A 85K+ ROAD HAZARD','205/65R15 ARMSTRONG BLU-TRAC PC 99H XL 700-A-A 85K+ ROAD HAZARD',72.44,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"195/45R16\", \"Traction\": \"A\", \"Load Index\": \"99\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(30,'1200048865','195/45R16 ARMSTRONG BLU-TRAC HP 84V XL 340-A-A 45K+ ROAD HAZARD','195/45R16 ARMSTRONG BLU-TRAC HP 84V XL 340-A-A 45K+ ROAD HAZARD',75.86,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(31,'1200043083','205/55R16 ARMSTRONG BLU-TRAC PC 94V XL 700-A-A 85K+ ROAD HAZARD','205/55R16 ARMSTRONG BLU-TRAC PC 94V XL 700-A-A 85K+ ROAD HAZARD',73.61,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"215/55R16\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"94\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(32,'1200043090','215/55R16 ARMSTRONG BLU-TRAC HP 97W XL 340-A-A 45K+ ROAD HAZARD','215/55R16 ARMSTRONG BLU-TRAC HP 97W XL 340-A-A 45K+ ROAD HAZARD',79.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(33,'1200043052','215/60R16 ARMSTRONG BLU-TRAC PC 99V XL 700-A-A 85K+ ROAD HAZARD','215/60R16 ARMSTRONG BLU-TRAC PC 99V XL 700-A-A 85K+ ROAD HAZARD',79.35,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"225/60R16\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"99\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(34,'1200043060','225/60R16 ARMSTRONG BLU-TRAC PC 102V XL 700-A-A 85K+ ROAD HAZARD','225/60R16 ARMSTRONG BLU-TRAC PC 102V XL 700-A-A 85K+ ROAD HAZARD',80.42,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"225/45R17\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"102\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(35,'1200043097','225/45R17 ARMSTRONG BLU-TRAC HP 94Y XL 340-A-A 45K+ ROAD HAZARD','225/45R17 ARMSTRONG BLU-TRAC HP 94Y XL 340-A-A 45K+ ROAD HAZARD',80.92,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(36,'1200043062','225/60R17 ARMSTRONG BLU-TRAC PC 99V 700-A-A 85K+ ROAD HAZARD','225/60R17 ARMSTRONG BLU-TRAC PC 99V 700-A-A 85K+ ROAD HAZARD',99.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"235/65R17 LT235/80R17\", \"Models\": \"BLU-TRAC TRU-TRAC\", \"Season\": \"All Season All Season\", \"Traction\": \"700-A-A\", \"Load Index\": \"120\", \"Tread-Wear\": \"Tread-Wear\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"99 Speed Rating V\", \"Vehicle Type\": \"Passenger All Terrain\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(37,'1200043017','235/65R17 ARMSTRONG TRU-TRAC A/T 108H XL 560-A-B 60K + ROAD HAZARD','235/65R17 ARMSTRONG TRU-TRAC A/T 108H XL 560-A-B 60K + ROAD HAZARD',101.39,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"245/45R18\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"560-A-B\", \"Road-Hazard\": \"Traction B\", \"Temperature\": \"108 Speed Rating H\", \"Vehicle Type\": \"All Terrain\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(38,'1200046655','LT235/80R17 ARMSTRONG TRU-TRAC A/T 120/117R M+S 60K + ROAD HAZARD','LT235/80R17 ARMSTRONG TRU-TRAC A/T 120/117R M+S 60K + ROAD HAZARD',128.71,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating R\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(39,'1200043111','245/45R18 ARMSTRONG BLU-TRAC HP 100W XL 340-A-B 45K+ ROAD HAZARD','245/45R18 ARMSTRONG BLU-TRAC HP 100W XL 340-A-B 45K+ ROAD HAZARD',99.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction B\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(40,'1200046734','235/45R18 ARMSTRONG BLU-TRAC HP 98W XL 340-A-A 45K + ROAD HAZARD','235/45R18 ARMSTRONG BLU-TRAC HP 98W XL 340-A-A 45K + ROAD HAZARD',87.35,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(41,'1200056256','245/60R18 ARMSTRONG TRU-TRAC SU 105V M+S 440-A-A 65K+ROAD HAZARD','245/60R18 ARMSTRONG TRU-TRAC SU 105V M+S 440-A-A 65K+ROAD HAZARD',102.60,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"255/70R18\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"105\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(42,'1200056261','255/70R18 ARMSTRONG TRU-TRAC H/T 113H M+S 740-A-A 65K+ ROAD HAZARD','255/70R18 ARMSTRONG TRU-TRAC H/T 113H M+S 740-A-A 65K+ ROAD HAZARD',120.35,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"225/35R19\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"113\", \"Tread-Wear\": \"740-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Highway Terrain\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(43,'1200046743','225/35R19 ARMSTRONG BLU-TRAC HP 88W XL M+S 340A-A 45K+ ROAD HAZARD','225/35R19 ARMSTRONG BLU-TRAC HP 88W XL M+S 340A-A 45K+ ROAD HAZARD',88.02,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(44,'1200046736','245/40R19 ARMSTRONG BLU-TRAC HP 98Y XL M+S340-A-A 35K+ ROAD HAZARD','245/40R19 ARMSTRONG BLU-TRAC HP 98Y XL M+S340-A-A 35K+ ROAD HAZARD',101.39,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 35K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(45,'1200046645','235/55R19 ARMSTRONG TRU-TRAC SU 105V XL M+S 440-A-A 65K+ ROAD HAZARD','235/55R19 ARMSTRONG TRU-TRAC SU 105V XL M+S 440-A-A 65K+ ROAD HAZARD',107.90,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"225/35R20\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"105\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(46,'1200043094','225/35R20 ARMSTRONG BLU-TRAC HP 90Y XL M+S 340-A-B 45K + ROAD HAZARD','225/35R20 ARMSTRONG BLU-TRAC HP 90Y XL M+S 340-A-B 45K + ROAD HAZARD',89.14,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction B\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(47,'1200043108','245/35R20 ARMSTRONG BLU-TRAC HP 95Y XL M+S 340-A-B 45K+ ROAD HAZARD','245/35R20 ARMSTRONG BLU-TRAC HP 95Y XL M+S 340-A-B 45K+ ROAD HAZARD',92.39,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction B\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(48,'1200043031','185/65R14 ARMSTRONG BLU-TRAC PC 86H 700-A-A 85K+ ROAD HAZARD','185/65R14 ARMSTRONG BLU-TRAC PC 86H 700-A-A 85K+ ROAD HAZARD',62.66,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"185/60R15\", \"Models\": \"BLU-TRAC BLU-TRAC\", \"Season\": \"All Season All Season\", \"Traction\": \"A\", \"Load Index\": \"86\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Passenger Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(49,'1200046722','185/60R15 ARMSTRONG BLU-TRAC PC 88H 700-A-A 85K+ ROAD HAZARD','185/60R15 ARMSTRONG BLU-TRAC PC 88H 700-A-A 85K+ ROAD HAZARD',89.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"235/75R15\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"88\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"All Terrain\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(50,'1200043020','235/75R15 ARMSTRONG TRU-TRAC A/T 109T XL M+S 560-A-B 60K+ ROAD HAZARD','235/75R15 ARMSTRONG TRU-TRAC A/T 109T XL M+S 560-A-B 60K+ ROAD HAZARD',109.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"195/50R16\", \"Traction\": \"B\", \"Load Index\": \"109\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(51,'1200048869','195/50R16 ARMSTRONG BLUE-TRAC HP 88V XL 340-A-A 45K+ ROAD HAZARD $74.20 195/','195/50R16 ARMSTRONG BLUE-TRAC HP 88V XL 340-A-A 45K+ ROAD HAZARD $74.20 195/',74.20,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"235/70R16\", \"Models\": \"BLUE-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"88\", \"Tread-Wear\": \"340-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Highway Terrain\", \"Mileage Warranty\": \"45K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(52,'1200043018','235/70R16 ARMSTRONG TRU-TRAC H/T 106H M+S 740-A-A 65K+ ROAD HAZARD','235/70R16 ARMSTRONG TRU-TRAC H/T 106H M+S 740-A-A 65K+ ROAD HAZARD',109.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"235/70R16\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"106\", \"Tread-Wear\": \"740-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Highway Terrain\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(53,'1200057896','235/70R16 ARMSTRONG TRU-TRAC A/T 109T XL M+S 560-A-B 60K+ ROAD HAZARD','235/70R16 ARMSTRONG TRU-TRAC A/T 109T XL M+S 560-A-B 60K+ ROAD HAZARD',109.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"LT305/70R16\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"B\", \"Load Index\": \"109\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Vehicle Type\": \"All Terrain\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(54,'1200046654','LT305/70R16 ARMSTRONG TRU-TRAC A/T 124/121R 10PLY M+S 60K+ ROAD HAZARD','LT305/70R16 ARMSTRONG TRU-TRAC A/T 124/121R 10PLY M+S 60K+ ROAD HAZARD              ARMSTRONG      Tire',165.46,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(55,'1200043088','215/50R17 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ ROAD HAZARD','215/50R17 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ ROAD HAZARD',80.82,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(56,'1200046651','LT235/85R16 ARMSTRONG TRU-TRAC A/T 127/124R 10PLY M+S 60K+ ROAD HAZARD','LT235/85R16 ARMSTRONG TRU-TRAC A/T 127/124R 10PLY M+S 60K+ ROAD HAZARD              ARMSTRONG      Tire',129.99,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(57,'1200046656','LT245/75R17 ARMSTRONG TRU-TRAC A/T M+S 121/118S 10PLY 60K+ ROAD HAZARD','LT245/75R17 ARMSTRONG TRU-TRAC A/T M+S 121/118S 10PLY 60K+ ROAD HAZARD               ARMSTRONG      Tire',133.47,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(58,'1200050570','LT35X12.50R17 ARMSTRONG DESERT DOG M/T 121Q 10PLY','LT35X12.50R17 ARMSTRONG DESERT DOG M/T 121Q 10PLY',209.17,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/DESERTGOD-MT.jpg','{\"Size\": \"225/40R18\", \"Models\": \"DESERT\", \"Season\": \"All Season\", \"Load Index\": \"121\", \"Speed Rating\": \"Q\", \"Vehicle Type\": \"Mud Terrain\", \"Mileage Warranty\": \"Road-Hazard No\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(59,'1200043096','225/40R18 ARMSTRONG BLU-TRAC HP 92Y XL M+S 340-A-A 45K+ ROAD HAZARD','225/40R18 ARMSTRONG BLU-TRAC HP 92Y XL M+S 340-A-A 45K+ ROAD HAZARD',81.11,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(60,'1200043067','255/50R19 ARMSTRONG TRU-TRAC SU 107W XL M+S 440-A-A 65K+ROAD HAZARD','255/50R19 ARMSTRONG TRU-TRAC SU 107W XL M+S 440-A-A 65K+ROAD HAZARD',117.83,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"245/50R20\", \"Models\": \"TRU-TRAC TRU-TRAC BLU-TRAC DESERT DESERT TRU-TRAC TRU-TRAC TRU-TRAC TRU-TRAC\", \"Season\": \"All Season All Season All Season All Season All Season All Season All Season All Season All Season\", \"Traction\": \"A\", \"Load Index\": \"107\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"W\", \"Vehicle Type\": \"Sports Utility Sports Utility Sports Utility Mud Terrain Mud Terrain Sports Utility Sports Utility Sports Utility Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(61,'1200056257','245/50R20 ARMSTRONG TRU-TRAC SU 102V M+S 440-A-A 65K+ ROAD HAZARD','245/50R20 ARMSTRONG TRU-TRAC SU 102V M+S 440-A-A 65K+ ROAD HAZARD',116.84,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"255/50R20 LT33X12.50R20 LT37X12.50R20 295/40R21\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"102\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Highway Terrain\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(62,'1200056259','255/50R20 ARMSTRONG BLU-TRAC SU 109V XL M+S 440-A-A 65K+ ROAD HAZARD','255/50R20 ARMSTRONG BLU-TRAC SU 109V XL M+S 440-A-A 65K+ ROAD HAZARD',130.92,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"275/45R21\", \"Traction\": \"A\", \"Load Index\": \"109\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A Temperature Temperature Temperature A\", \"Speed Rating\": \"V\", \"Mileage Warranty\": \"65K Mileage Warranty\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(63,'1200050562','LT33X12.50R20 ARMSTRONG DESERT DOG M/T 119Q 12PLY 80psi','LT33X12.50R20 ARMSTRONG DESERT DOG M/T 119Q 12PLY 80psi',220.35,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"275/50R21\", \"Traction\": \"Traction\", \"Load Index\": \"119\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"No\", \"Temperature\": \"A\", \"Speed Rating\": \"Q\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(64,'1200050569','LT37X12.50R20 ARMSTRONG DESERT DOG M/T M+S 126Q 10PLY','LT37X12.50R20 ARMSTRONG DESERT DOG M/T M+S 126Q 10PLY',255.27,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"285/45R22\", \"Traction\": \"A\", \"Load Index\": \"126\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"No\", \"Temperature\": \"A\", \"Speed Rating\": \"Q\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(65,'1200056627','295/40R21 ARMSTRONG TRU-TRAC SU 111Y XL M+S 440-A-A 65K+ ROAD HAZARD','295/40R21 ARMSTRONG TRU-TRAC SU 111Y XL M+S 440-A-A 65K+ ROAD HAZARD',156.28,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"265/65R18 LT225/75R16\", \"Traction\": \"A\", \"Load Index\": \"111\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A Temperature\", \"Speed Rating\": \"Y\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(66,'1200056624','275/45R21 ARMSTRONG TRU-TRAC SU 110Y XL M+S 440-A-A 65K+ ROAD HAZARD','275/45R21 ARMSTRONG TRU-TRAC SU 110Y XL M+S 440-A-A 65K+ ROAD HAZARD',147.74,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Traction\": \"A\", \"Load Index\": \"110\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Speed Rating\": \"Y\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(67,'1200056625','275/50R21 ARMSTRONG TRU-TRAC SU 113V XL M+S 440-A-A 65K+ ROAD HAZARD','275/50R21 ARMSTRONG TRU-TRAC SU 113V XL M+S 440-A-A 65K+ ROAD HAZARD',146.65,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Traction\": \"A\", \"Load Index\": \"113\", \"Road-Hazard\": \"Yes\", \"Speed Rating\": \"V\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(68,'1200056626','285/45R22 ARMSTRONG TRU-TRAC SU 114Y XL M+S 440-A-A 65K+ ROAD HAZARD','285/45R22 ARMSTRONG TRU-TRAC SU 114Y XL M+S 440-A-A 65K+ ROAD HAZARD',136.34,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Load Index\": \"114\", \"Road-Hazard\": \"Yes\", \"Speed Rating\": \"Y\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(69,'1200056262','265/65R18 ARMSTRONG TRU-TRAC H/T 114H M+S 740-A-A 65K + ROAD HAZARD','265/65R18 ARMSTRONG TRU-TRAC H/T 114H M+S 740-A-A 65K + ROAD HAZARD',122.23,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Load Index\": \"114\", \"Road-Hazard\": \"Yes\", \"Speed Rating\": \"H\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(70,'1200046650','LT225/75R16 ARMSTRONG TRU-TRAC A/T M+S 115/112S 10PLY 60K+ ROAD HAZARD','LT225/75R16 ARMSTRONG TRU-TRAC A/T M+S 115/112S 10PLY 60K+ ROAD HAZARD               ARMSTRONG      Tire',113.21,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(71,'1200046737','245/45R19 ARMSTRONG BLU-TRAC HP M+S 102Y 340-A-A 45K+ ROAD HAZARD','245/45R19 ARMSTRONG BLU-TRAC HP M+S 102Y 340-A-A 45K+ ROAD HAZARD',99.61,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Tread-Wear\": \"Traction\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(72,'1200057898','265/60R18 ARMSTRONG TRU-TRAC A/T 114T XL M+S 560-A-B 60K+ROAD HAZARD','265/60R18 ARMSTRONG TRU-TRAC A/T 114T XL M+S 560-A-B 60K+ROAD HAZARD',129.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"265/70R16\", \"Models\": \"TRU-TRAC TRU-TRAC\", \"Season\": \"All Season All Season\", \"Traction\": \"B\", \"Load Index\": \"114\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Vehicle Type\": \"All Terrain Highway Terrain\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(73,'1200043025','265/70R16 ARMSTRONG TRU-TRAC H/T 112H 740-A-A 65K+ROAD HAZARD','265/70R16 ARMSTRONG TRU-TRAC H/T 112H 740-A-A 65K+ROAD HAZARD',109.88,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"265/70R16 LT225/75R16\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"112\", \"Tread-Wear\": \"740-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"All Terrain\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(74,'1200057899','265/70R16 ARMSTRONG TRU-TRAC A/T 116T M+S 560-A-B 60K+ROAD HAZARD','265/70R16 ARMSTRONG TRU-TRAC A/T 116T M+S 560-A-B 60K+ROAD HAZARD',116.44,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Traction\": \"B\", \"Load Index\": \"116\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(75,'1200046664','LT225/75R16 ARMSTRONG TRU-TRAC H/T 115/112T 10PLY M+S 65K+ROAD HAZARD','LT225/75R16 ARMSTRONG TRU-TRAC H/T 115/112T 10PLY M+S 65K+ROAD HAZARD                ARMSTRONG      Tire',110.82,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(76,'1200046652','LT245/75R16 ARMSTRONG TRU-TRAC A/T 120/116S 10PLY 65K+ROAD HAZARD','LT245/75R16 ARMSTRONG TRU-TRAC A/T 120/116S 10PLY 65K+ROAD HAZARD',126.95,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"215/45R17\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Load Index\": \"120\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating S\", \"Vehicle Type\": \"All Terrain\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(77,'1200043086','215/45R17 ARMSTRONG BLU-TRAC HP 91W M+S 340-A-A 45K+ROAD HAZARD','215/45R17 ARMSTRONG BLU-TRAC HP 91W M+S 340-A-A 45K+ROAD HAZARD',77.33,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models Models\", \"Models\": \"Load Index Load Index\", \"Season\": \"All Season All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(78,'1200043100','225/50R17 ARMSTRONG BLU-TRAC HP 98W XL M+S 340-A-A 45K+ROAD HAZARD','225/50R17 ARMSTRONG BLU-TRAC HP 98W XL M+S 340-A-A 45K+ROAD HAZARD',86.61,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(79,'1200043092','215/55R17 ARMSTRONG BLU-TRAC HP 98W XL M+S 340-A-A 45K+ROAD HAZARD','215/55R17 ARMSTRONG BLU-TRAC HP 98W XL M+S 340-A-A 45K+ROAD HAZARD',82.78,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(80,'1200042720','225/65R17 ARMSTRONG TRU-TRAC H/T 102H M+S 740-A-A 65K+ROAD HAZARD','225/65R17 ARMSTRONG TRU-TRAC H/T 102H M+S 740-A-A 65K+ROAD HAZARD',94.28,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"225/65R17\", \"Models\": \"TRU-TRAC TRU-TRAC\", \"Season\": \"All Season All Season\", \"Traction\": \"A\", \"Load Index\": \"102\", \"Tread-Wear\": \"740-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Highway Terrain All Terrain\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(81,'1200057894','225/65R17 ARMSTRONG TRU-TRAC A/T 106H XL M+S 560-A-B 60K+ROAD HAZARD','225/65R17 ARMSTRONG TRU-TRAC A/T 106H XL M+S 560-A-B 60K+ROAD HAZARD',93.34,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"265/70R17 LT265/70R17\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"B\", \"Load Index\": \"106\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"All Terrain\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(82,'1200057900','265/70R17 ARMSTRONG TRU-TRAC A/T 116T XL M+S 560-A-B 60K+ROAD HAZARD','265/70R17 ARMSTRONG TRU-TRAC A/T 116T XL M+S 560-A-B 60K+ROAD HAZARD',129.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Traction\": \"B\", \"Load Index\": \"116\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(83,'1200046657','LT265/70R17 ARMSTRONG TRU-TRAC A/T 121/118S 10PLY M+S 60K+ROAD HAZARD','LT265/70R17 ARMSTRONG TRU-TRAC A/T 121/118S 10PLY M+S 60K+ROAD HAZARD                ARMSTRONG      Tire',149.99,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(84,'1200046662','265/60R18 ARMSTRONG TRU-TRAC H/T 110H M+S 740-A-A 65K+ROAD HAZARD','265/60R18 ARMSTRONG TRU-TRAC H/T 110H M+S 740-A-A 65K+ROAD HAZARD',129.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"275/55R20\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"110\", \"Tread-Wear\": \"740-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Highway Terrain\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(85,'1200046649','275/55R20 ARMSTRONG TRU-TRAC A/T 117T XL M+S 560-A-B 60K+ROAD HAZARD','275/55R20 ARMSTRONG TRU-TRAC A/T 117T XL M+S 560-A-B 60K+ROAD HAZARD',139.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"LT285/55R20\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"B\", \"Load Index\": \"117\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Vehicle Type\": \"All Terrain\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(86,'1200046659','LT285/55R20 ARMSTRONG TRU-TRAC A/T M+S 122/129S 10PLY 60K+ROAD HAZARD','LT285/55R20 ARMSTRONG TRU-TRAC A/T M+S 122/129S 10PLY 60K+ROAD HAZARD                ARMSTRONG      Tire',171.77,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(87,'1200057901','275/60R20 ARMSTRONG TRU-TRAC A/T 116T XL M+S 560-A-B 60K+ROAD HAZARD','275/60R20 ARMSTRONG TRU-TRAC A/T 116T XL M+S 560-A-B 60K+ROAD HAZARD',137.73,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"195/55R16\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"B\", \"Load Index\": \"116\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Vehicle Type\": \"All Terrain\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(88,'1200046726','195/55R16 ARMSTRONG BLU-TRAC HP 91V XL M+S 340-A-A 45K+ROAD HAZARD','195/55R16 ARMSTRONG BLU-TRAC HP 91V XL M+S 340-A-A 45K+ROAD HAZARD',71.01,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(89,'1200043027','265/70R17 ARMSTRONG TRU-TRAC H/T 115H M+S 740-A-A 65K+ROAD HAZARD','265/70R17 ARMSTRONG TRU-TRAC H/T 115H M+S 740-A-A 65K+ROAD HAZARD',129.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"LT275/65R18 205/70R15\", \"Models\": \"TRU-TRAC TRU-TRAC BLU-TRAC BLU-TRAC TRU-TRAC TRU-TRAC TRU-TRAC TRU-TRAC TRU-TRAC DESERT TRU-TRAC DESERT BLU-TRAC TRU-TRAC BLU-TRAC TRU-TRAC TRU-TRAC TRU-TRAC BLU-TRAC\", \"Season\": \"All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season All Season\", \"Traction\": \"740-A-A\", \"Load Index\": \"123\", \"Tread-Wear\": \"Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear Tread-Wear\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"115 Speed Rating H\", \"Vehicle Type\": \"Highway Terrain Highway Terrain Passenger Passenger\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(90,'1200046672','LT275/65R18 ARMSTRONG TRU-TRAC H/T 123/120R 10PLY 65K+ ROAD HAZARD','LT275/65R18 ARMSTRONG TRU-TRAC H/T 123/120R 10PLY 65K+ ROAD HAZARD',142.96,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"185/55R16 LT265/75R16 265/65R17 LT245/75R17 235/60R18 LT275/70R18 35X12.50R18LT\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"700-A-A\", \"Load Index\": \"123\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating R\", \"Vehicle Type\": \"All Terrain All Terrain\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(91,'1200043050','205/70R15 ARMSTRONG BLU-TRAC PC 100H XL 700-A-A 85K+ROAD HAZARD','205/70R15 ARMSTRONG BLU-TRAC PC 100H XL 700-A-A 85K+ROAD HAZARD',76.54,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"225/55R19\", \"Traction\": \"700-A-A\", \"Load Index\": \"121\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"100 Speed Rating H\", \"Vehicle Type\": \"Highway Terrain Sports Utility Highway Terrain Mud Terrain Sports Utility Mud Terrain Passenger Sports Utility Passenger Highway Terrain Sports Utility Sports Utility Passenger\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(92,'1200056565','185/55R16 ARMSTRONG BLU-TRAC PC 87H XL 700-A-A 85K+ROAD HAZARD','185/55R16 ARMSTRONG BLU-TRAC PC 87H XL 700-A-A 85K+ROAD HAZARD',77.06,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"35X12.50R20LT\", \"Traction\": \"560-A-B\", \"Load Index\": \"125\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"87 Speed Rating H\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(93,'1200046653','LT265/75R16 ARMSTRONG TRU-TRAC A/T 123/120R 10PLY 65K+ROAD HAZARD','LT265/75R16 ARMSTRONG TRU-TRAC A/T 123/120R 10PLY 65K+ROAD HAZARD',155.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"235/65R16\", \"Traction\": \"440-A-A\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating R\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(94,'1200056568','265/65R17 ARMSTRONG TRU-TRAC A/T 116T XL 560-A-B 60K+ROAD HAZARD','265/65R17 ARMSTRONG TRU-TRAC A/T 116T XL 560-A-B 60K+ROAD HAZARD',123.40,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"265/40R21\", \"Traction\": \"440-A-A\", \"Road-Hazard\": \"Traction B\", \"Temperature\": \"116 Speed Rating T\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(95,'1200046669','LT245/75R17 ARMSTRONG TRU-TRAC H/T 121/118S 10PLY 65K+ ROAD HAZARD','LT245/75R17 ARMSTRONG TRU-TRAC H/T 121/118S 10PLY 65K+ ROAD HAZARD',122.11,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"175/70R14\", \"Traction\": \"700-A-A\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating S\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(96,'1200046711','235/60R18 ARMSTRONG TRU-TRAC SU 107W XL M+S 440-A-A 65K+ROAD HAZARD','235/60R18 ARMSTRONG TRU-TRAC SU 107W XL M+S 440-A-A 65K+ROAD HAZARD',114.39,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"265/65R17\", \"Traction\": \"440-A-A\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"107 Speed Rating W\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(97,'1200046673','LT275/70R18 ARMSTRONG TRU-TRAC H/T 125/122S 10PLY 65K+ ROAD HAZARD','LT275/70R18 ARMSTRONG TRU-TRAC H/T 125/122S 10PLY 65K+ ROAD HAZARD',125.41,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"255/55R18\", \"Traction\": \"700-A-A\", \"Road-Hazard\": \"Traction Traction\", \"Temperature\": \"Speed Rating S\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(98,'1200050568','35X12.50R18LT ARMSTRONG DESERT DOG M/T 128Q 12PLY 80psi','35X12.50R18LT ARMSTRONG DESERT DOG M/T 128Q 12PLY 80psi',217.38,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"275/40R22\", \"Traction\": \"740-A-A\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"128 Speed Rating Q\", \"Mileage Warranty\": \"Road-Hazard No\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(99,'1200046709','225/55R19 ARMSTRONG TRU-TRAC SU 99V M+S 440-A-A 65K+ROAD HAZARD','225/55R19 ARMSTRONG TRU-TRAC SU 99V M+S 440-A-A 65K+ROAD HAZARD',116.62,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"175/70R13\", \"Traction\": \"440-A-A\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"99 Speed Rating V\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(100,'1200050565','35X12.50R20LT ARMSTRONG DESERT DOG M/T 125Q 12PLY 80psi','35X12.50R20LT ARMSTRONG DESERT DOG M/T 125Q 12PLY 80psi',237.23,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"205/65R16\", \"Traction\": \"440-A-A\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"125 Speed Rating Q\", \"Mileage Warranty\": \"Road-Hazard No\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(101,'1200043064','235/65R16 ARMSTRONG BLU-TRAC PC 103H 700-A-A 85K+ROAD HAZARD','235/65R16 ARMSTRONG BLU-TRAC PC 103H 700-A-A 85K+ROAD HAZARD',99.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"255/35R19\", \"Traction\": \"700-A-A\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"103 Speed Rating H\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(102,'1200056622','265/40R21 ARMSTRONG TRU-TRAC SU 105Y XL M+S 440-A-A 65K+ROAD HAZARD','265/40R21 ARMSTRONG TRU-TRAC SU 105Y XL M+S 440-A-A 65K+ROAD HAZARD',150.92,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Traction\": \"700-A-A\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"105 Speed Rating Y\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(103,'1200046719','175/70R14 ARMSTRONG BLU-TRAC PC 88T XL 700-A-A 85K+ ROAD HAZARD','175/70R14 ARMSTRONG BLU-TRAC PC 88T XL 700-A-A 85K+ ROAD HAZARD',79.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Road-Hazard\": \"Traction A\", \"Temperature\": \"88 Speed Rating T\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(104,'1200046661','265/65R17 ARMSTRONG TRU-TRAC H/T 112H 740-A-A 65K+ ROAD HAZARD','265/65R17 ARMSTRONG TRU-TRAC H/T 112H 740-A-A 65K+ ROAD HAZARD',112.60,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Road-Hazard\": \"Traction A\", \"Temperature\": \"112 Speed Rating H\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(105,'1200043069','255/55R18 ARMSTRONG TRU-TRAC SU 109W XL M+S 440-A-A 65K+ROAD HAZARD','255/55R18 ARMSTRONG TRU-TRAC SU 109W XL M+S 440-A-A 65K+ROAD HAZARD',111.17,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Road-Hazard\": \"Traction A\", \"Temperature\": \"109 Speed Rating W\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(106,'1200060616','275/40R22 ARMSTRONG TRU-TRAC SU 108Y XL M+S 440-A-A 65K+ROAD HAZARD','275/40R22 ARMSTRONG TRU-TRAC SU 108Y XL M+S 440-A-A 65K+ROAD HAZARD',139.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Road-Hazard\": \"Traction A\", \"Temperature\": \"108 Speed Rating Y\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(107,'1200048871','175/70R13 ARMSTRONG BLU-TRAC PC 82T M+S 700-A-A 85K+ ROAD HAZARD','175/70R13 ARMSTRONG BLU-TRAC PC 82T M+S 700-A-A 85K+ ROAD HAZARD',59.40,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Road-Hazard\": \"Traction A\", \"Temperature\": \"82 Speed Rating T\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(108,'1200046724','205/65R16 ARMSTRONG BLU-TRAC PC 95V 700-A-A 85K+ ROAD HAZARD','205/65R16 ARMSTRONG BLU-TRAC PC 95V 700-A-A 85K+ ROAD HAZARD',89.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Temperature\": \"95 Speed Rating V\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(109,'1200046739','255/35R19 ARMSTRONG BLU-TRAC HP 96W XL M+S 340-A-A 45K+ROAD HAZARD','255/35R19 ARMSTRONG BLU-TRAC HP 96W XL M+S 340-A-A 45K+ROAD HAZARD',109.33,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models Models\", \"Models\": \"Load Index Load Index\", \"Season\": \"All Season All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(110,'1200060607','275/35R19 ARMSTRONG BLU-TRAC HP 100Y XL M+S 340-A-A 45K+ROAD HAZARD','275/35R19 ARMSTRONG BLU-TRAC HP 100Y XL M+S 340-A-A 45K+ROAD HAZARD',123.66,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(111,'1200060608','275/40R19 ARMSTRONG BLU-TRAC HP 105Y XL M+S 340-A-A 45K+ROAD HAZARD','275/40R19 ARMSTRONG BLU-TRAC HP 105Y XL M+S 340-A-A 45K+ROAD HAZARD',114.34,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(112,'1200046699','LT285/75R16 ARMSTRONG TRU-TRAC H/T 126/123R 10PLY 65K+ ROAD HAZARD','LT285/75R16 ARMSTRONG TRU-TRAC H/T 126/123R 10PLY 65K+ ROAD HAZARD',171.78,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"215/60R17\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Load Index\": \"126\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating R\", \"Vehicle Type\": \"Highway Terrain\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(113,'1200046729','215/60R17 ARMSTRONG BLU-TRAC HP 96H 340-A-A 45K+ ROAD HAZARD','215/60R17 ARMSTRONG BLU-TRAC HP 96H 340-A-A 45K+ ROAD HAZARD',85.62,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models Models Models Models\", \"Models\": \"Load Index Load Index Load Index Load Index\", \"Season\": \"All Season All Season All Season All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear Tread-Wear Tread-Wear Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(114,'1200048863','195/50R15 ARMSTRONG BLU-TRAC HP 86V XL M+S 340-A-A 45K+ROAD HAZARD','195/50R15 ARMSTRONG BLU-TRAC HP 86V XL M+S 340-A-A 45K+ROAD HAZARD',68.36,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(115,'1200048861','185/55R15 ARMSTRONG BLU-TRAC HP 82V M+S 340-A-A 45K+ROAD HAZARD','185/55R15 ARMSTRONG BLU-TRAC HP 82V M+S 340-A-A 45K+ROAD HAZARD',66.95,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(116,'1200043054','215/65R16 ARMSTRONG BLU-TRAC PC 102H XL 700-A-A 85K+ ROAD HAZARD','215/65R16 ARMSTRONG BLU-TRAC PC 102H XL 700-A-A 85K+ ROAD HAZARD',85.45,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 85K\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(117,'1200046725','195/55R15 ARMSTRONG BLU-TRAC HP 85V M+S 340-A-A 45K+ROAD HAZARD','195/55R15 ARMSTRONG BLU-TRAC HP 85V M+S 340-A-A 45K+ROAD HAZARD',69.57,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(118,'1200043030','175/65R14 ARMSTRONG BLU-TRAC PC 82H M+S 700-A-A 85K+ ROAD HAZARD','175/65R14 ARMSTRONG BLU-TRAC PC 82H M+S 700-A-A 85K+ ROAD HAZARD',60.49,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"265/40R22 LT235/85R16 285/40R22\", \"Models\": \"BLU-TRAC TRU-TRAC TRU-TRAC TRU-TRAC TRU-TRAC\", \"Season\": \"All Season All Season All Season All Season All Season\", \"Traction\": \"700-A-A\", \"Load Index\": \"120\", \"Tread-Wear\": \"Tread-Wear Tread-Wear Tread-Wear Tread-Wear\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"82 Speed Rating H\", \"Vehicle Type\": \"Passenger Sports Utility Highway Terrain Sports Utility Light Truck\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(119,'1200060615','265/40R22 ARMSTRONG TRU-TRAC SU 106Y XL M+S 440-A-A 65K+ROAD HAZARD','265/40R22 ARMSTRONG TRU-TRAC SU 106Y XL M+S 440-A-A 65K+ROAD HAZARD',120.32,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"225/70R15C\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"440-A-A\", \"Load Index\": \"112\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"106 Speed Rating Y\", \"Vehicle Type\": \"All Terrain\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(120,'1200046665','LT235/85R16 ARMSTRONG TRU-TRAC H/T 120/116S 10PLY 65K+ ROAD HAZARD','LT235/85R16 ARMSTRONG TRU-TRAC H/T 120/116S 10PLY 65K+ ROAD HAZARD',129.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"225/70R16\", \"Traction\": \"440-A-A\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating S\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(121,'1200060618','285/40R22 ARMSTRONG TRU-TRAC SU 110Y XL M+S 440-A-A 65K+ROAD HAZARD','285/40R22 ARMSTRONG TRU-TRAC SU 110Y XL M+S 440-A-A 65K+ROAD HAZARD',132.95,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"235/45R17\", \"Traction\": \"560-A-B\", \"Road-Hazard\": \"Traction A\", \"Temperature\": \"110 Speed Rating Y\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(122,'1200060626','225/70R15C ARMSTRONG TRU-TRAC VAN 112/110T 8PLY 40K+ ROAD HAZARD','225/70R15C ARMSTRONG TRU-TRAC VAN 112/110T 8PLY 40K+ ROAD HAZARD',94.48,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating T\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(123,'1200057895','225/70R16 ARMSTRONG TRU-TRAC A/T 107T XL M+S 560-A-B 60K+ROAD HAZARD','225/70R16 ARMSTRONG TRU-TRAC A/T 107T XL M+S 560-A-B 60K+ROAD HAZARD',93.22,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Road-Hazard\": \"Traction B\", \"Temperature\": \"107 Speed Rating T\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(124,'1200043106','235/45R17 ARMSTRONG BLU-TRAC HP 97W XL M+S 340-A-A 45K+ ROAD HAZARD','235/45R17 ARMSTRONG BLU-TRAC HP 97W XL M+S 340-A-A 45K+ ROAD HAZARD',84.87,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(125,'1200046670','LT265/70R17 ARMSTRONG TRU-TRAC H/T 121/118T 10PLY M+S 65K+ROAD HAZARD','LT265/70R17 ARMSTRONG TRU-TRAC H/T 121/118T 10PLY M+S 65K+ROAD HAZARD                ARMSTRONG      Tire',149.99,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(126,'1200046740','255/45R18 ARMSTRONG BLU-TRAC HP 103W XL M+S 340-A-A 45K+ ROAD HAZARD','255/45R18 ARMSTRONG BLU-TRAC HP 103W XL M+S 340-A-A 45K+ ROAD HAZARD',97.02,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(127,'1200046735','245/35R19 ARMSTRONG BLUE-TRAC HP 93W XL M+S 340-A-A 45K+ ROAD HAZARD','245/35R19 ARMSTRONG BLUE-TRAC HP 93W XL M+S 340-A-A 45K+ ROAD HAZARD                  ARMSTRONG      Tire',97.17,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"BLUE-TRAC\", \"Models\": \"93 Speed Rating W\", \"Season\": \"Vehicle Type\", \"Traction\": \"Mileage Warranty 45K\", \"Tread-Wear\": \"Road-Hazard Yes\", \"Temperature\": \"340-A-A\", \"Vehicle Type\": \"225/55R16\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(128,'1200043102','225/55R16 ARMSTRONG BLU-TRAC HP 99W XL M+S 340-A-A 45K+ROAD HAZARD','225/55R16 ARMSTRONG BLU-TRAC HP 99W XL M+S 340-A-A 45K+ROAD HAZARD',93.59,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(129,'1200046723','235/60R16 ARMSTRONG BLU-TRAC PC 100V 700-A-A 85K+ ROAD HAZARD','235/60R16 ARMSTRONG BLU-TRAC PC 100V 700-A-A 85K+ ROAD HAZARD',89.58,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"215/70R16\", \"Models\": \"BLU-TRAC TRU-TRAC TRU-TRAC\", \"Season\": \"All Season All Season All Season\", \"Traction\": \"A\", \"Load Index\": \"100\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Passenger Highway Terrain Highway Terrain\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(130,'1200042718','215/70R16 ARMSTRONG TRU-TRAC H/T 100H M+S 440-A-A 65K + ROAD HAZARD','215/70R16 ARMSTRONG TRU-TRAC H/T 100H M+S 440-A-A 65K + ROAD HAZARD',90.71,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"225/70R16\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"100\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(131,'1200042722','225/70R16 ARMSTRONG TRU-TRAC H/T 103H M+S 440-A-A 65K + ROAD HAZARD','225/70R16 ARMSTRONG TRU-TRAC H/T 103H M+S 440-A-A 65K + ROAD HAZARD',98.45,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"215/65R17\", \"Traction\": \"A\", \"Load Index\": \"103\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(132,'1200043057','215/65R17 ARMSTRONG BLU-TRAC PC 99V M+S 700-A-A 85K+ ROAD HAZARD','215/65R17 ARMSTRONG BLU-TRAC PC 99V M+S 700-A-A 85K+ ROAD HAZARD',93.30,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"235/65R17\", \"Traction\": \"A\", \"Load Index\": \"99\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(133,'1200043015','235/65R17 ARMSTRONG TRU-TRAC H/T 108V XL M+S 440-A-A 65K + ROAD HAZARD','235/65R17 ARMSTRONG TRU-TRAC H/T 108V XL M+S 440-A-A 65K + ROAD HAZARD                 ARMSTRONG      Tire',100.28,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 65K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(134,'1200046731','235/50R18 ARMSTRONG BLU-TRAC HP 101W XL M+S 340-A-A 45K+ROAD HAZARD','235/50R18 ARMSTRONG BLU-TRAC HP 101W XL M+S 340-A-A 45K+ROAD HAZARD',96.50,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(135,'1200043073','275/45R20 ARMSTRONG TRU-TRAC SU 110W XL M+S 440-A-A 65K+ ROAD HAZARD','275/45R20 ARMSTRONG TRU-TRAC SU 110W XL M+S 440-A-A 65K+ ROAD HAZARD                  ARMSTRONG      Tire',117.00,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 65K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(136,'1200048854','215/55R18 ARMSTRONG TRU-TRAC SU 99V XL M+S 440-A-A 65K+ROAD HAZARD','215/55R18 ARMSTRONG TRU-TRAC SU 99V XL M+S 440-A-A 65K+ROAD HAZARD',97.81,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"225/55R18\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"99\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(137,'1200048856','225/55R18 ARMSTRONG TRU-TRAC SU 98V M+S 440-A-A 65K+ROAD HAZARD','225/55R18 ARMSTRONG TRU-TRAC SU 98V M+S 440-A-A 65K+ROAD HAZARD',109.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"235/55R18\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"98\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"V\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(138,'1200043065','235/55R18 ARMSTRONG TRU-TRAC SU 104W XL M+S 440-A-A 65K+ ROAD HAZARD $102.02 235','235/55R18 ARMSTRONG TRU-TRAC SU 104W XL M+S 440-A-A 65K+ ROAD HAZARD $102.02 235',102.02,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"275/60R20\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"104\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"W\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(139,'1200056452','275/60R20 ARMSTRONG TRU-TRAC H/T 115H M+S 440-A-A 65K + ROAD HAZARD','275/60R20 ARMSTRONG TRU-TRAC H/T 115H M+S 440-A-A 65K + ROAD HAZARD',129.45,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"265/45R21\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"115\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Highway Terrain\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(140,'1200056623','265/45R21 ARMSTRONG TRU-TRAC SU 108W XL M+S 440-A-A 65K+ROAD HAZARD','265/45R21 ARMSTRONG TRU-TRAC SU 108W XL M+S 440-A-A 65K+ROAD HAZARD',135.42,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"245/45R17\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"108\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"W\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(141,'1200046732','245/45R17 ARMSTRONG BLU-TRAC HP 99W XL M+S 340-A-A 45K+ ROAD HAZARD','245/45R17 ARMSTRONG BLU-TRAC HP 99W XL M+S 340-A-A 45K+ ROAD HAZARD',85.70,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(142,'1200057893','215/70R16 ARMSTRONG TRU-TRAC A/T 104T M+S 560-A-B 60K+ROAD HAZARD','215/70R16 ARMSTRONG TRU-TRAC A/T 104T M+S 560-A-B 60K+ROAD HAZARD',328.15,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-AT.jpg','{\"Size\": \"205/50R17\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"B\", \"Load Index\": \"104\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Vehicle Type\": \"All Terrain\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(143,'1200043080','205/50R17 ARMSTRONG BLU-TRAC HP 93W XL M+S 340-A-A 45K+ ROAD HAZARD','205/50R17 ARMSTRONG BLU-TRAC HP 93W XL M+S 340-A-A 45K+ ROAD HAZARD',75.83,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(144,'1200060625','215/70R15C ARMSTRONG TRU-TRAC VAN 109/107T 8PLY 40K+ ROAD HAZARD','215/70R15C ARMSTRONG TRU-TRAC VAN 109/107T 8PLY 40K+ ROAD HAZARD',89.10,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-VAN.jpg','{\"Size\": \"235/55R17\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Load Index\": \"109\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating T\", \"Vehicle Type\": \"Light Truck\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(145,'1200046742','235/55R17 ARMSTRONG BLU-TRAC HP 103W XL M+S 340-A-A 45K+ROAD HAZARD','235/55R17 ARMSTRONG BLU-TRAC HP 103W XL M+S 340-A-A 45K+ROAD HAZARD',88.11,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(146,'1200043084','205/55R16 ARMSTRONG BLU-TRAC HP 94W XL M+S 340-A-A 45K+ROAD HAZARD','205/55R16 ARMSTRONG BLU-TRAC HP 94W XL M+S 340-A-A 45K+ROAD HAZARD',93.59,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(147,'1200046668','LT235/80R17 ARMSTRONG TRU-TRAC H/T 120/117R 10PLY M+S 65K+ROAD HAZARD','LT235/80R17 ARMSTRONG TRU-TRAC H/T 120/117R 10PLY M+S 65K+ROAD HAZARD               ARMSTRONG      Tire',145.59,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Vehicle Type\": \"Size\", \"Mileage Warranty\": \"Road-Hazard Yes\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(148,'1200046715','265/45R20 ARMSTRONG TRU-TRAC SU 108Y XL M+S 440-A-A 65K+ROAD HAZARD','265/45R20 ARMSTRONG TRU-TRAC SU 108Y XL M+S 440-A-A 65K+ROAD HAZARD',124.79,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"255/45R20\", \"Models\": \"TRU-TRAC TRU-TRAC\", \"Season\": \"All Season All Season\", \"Traction\": \"A\", \"Load Index\": \"108\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"Y\", \"Vehicle Type\": \"Sports Utility Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(149,'1200063446','255/45R20 ARMSTRONG TRU-TRAC SU 105Y XL M+S 440-A-A 65K+ROAD HAZARD','255/45R20 ARMSTRONG TRU-TRAC SU 105Y XL M+S 440-A-A 65K+ROAD HAZARD',103.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"165/70R13\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"105\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"Y\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(150,'1200048866','165/70R13 ARMSTRONG BLU-TRAC PC 79T M+S 700-A-A 85K+ ROAD HAZARD','165/70R13 ARMSTRONG BLU-TRAC PC 79T M+S 700-A-A 85K+ ROAD HAZARD',201.14,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"245/50R17\", \"Traction\": \"A\", \"Load Index\": \"79\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(151,'1200063252','245/50R17 ARMSTRONG BLU-TRAC HP 99W M+S 340-A-A 45K+ROAD HAZARD','245/50R17 ARMSTRONG BLU-TRAC HP 99W M+S 340-A-A 45K+ROAD HAZARD',93.59,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(152,'1200043021','245/65R17 ARMSTRONG TRU-TRAC H/T 107H M+S 440-A-A 65K + ROAD HAZARD','245/65R17 ARMSTRONG TRU-TRAC H/T 107H M+S 440-A-A 65K + ROAD HAZARD',103.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"245/65R17\", \"Models\": \"TRU-TRAC TRU-TRAC\", \"Season\": \"All Season All Season\", \"Traction\": \"A\", \"Load Index\": \"107\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Highway Terrain All Terrain\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(153,'1200057897','245/65R17 ARMSTRONG TRU-TRAC A/T 111T XL 560-A-B 60K + ROAD HAZARD','245/65R17 ARMSTRONG TRU-TRAC A/T 111T XL 560-A-B 60K + ROAD HAZARD',114.39,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"265/70R18\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"B\", \"Load Index\": \"111\", \"Tread-Wear\": \"560-A-B\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Vehicle Type\": \"Highway Terrain\", \"Mileage Warranty\": \"60K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(154,'1200060613','265/70R18 ARMSTRONG TRU-TRAC H/T 116H M+S 440-A-A 65K + ROAD HAZARD','265/70R18 ARMSTRONG TRU-TRAC H/T 116H M+S 440-A-A 65K + ROAD HAZARD',119.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"245/40R20\", \"Traction\": \"A\", \"Load Index\": \"116\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(155,'1200060609','245/40R20 ARMSTRONG BLU-TRAC HP 99Y XL M+S 340-A-A 45K+ROAD HAZARD','245/40R20 ARMSTRONG BLU-TRAC HP 99Y XL M+S 340-A-A 45K+ROAD HAZARD',103.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(156,'1200063443','235/55R20 ARMSTRONG TRU-TRAC SU 105W XL M+S 440-A-A 65K+ ROAD HAZARD','235/55R20 ARMSTRONG TRU-TRAC SU 105W XL M+S 440-A-A 65K+ ROAD HAZARD                  ARMSTRONG      Tire',114.39,'USD','ARMSTRONG','Tire','[\"Tire\"]',NULL,'{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"Vehicle Type\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 65K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(157,'1200063442','235/75R15 ARMSTRONG BLU-TRAC PC 109T XL 700-A-A 85K+ ROAD HAZARD','235/75R15 ARMSTRONG BLU-TRAC PC 109T XL 700-A-A 85K+ ROAD HAZARD',343.69,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-PC.jpg','{\"Size\": \"205/55R17\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"109\", \"Tread-Wear\": \"700-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"T\", \"Vehicle Type\": \"Passenger\", \"Mileage Warranty\": \"85K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(158,'1200063254','205/55R17 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ROAD HAZARD','205/55R17 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ROAD HAZARD',93.59,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(159,'1200046667','LT265/75R16 ARMSTRONG TRU-TRAC H/T 123/120S 10PLY 65K+ ROAD HAZARD','LT265/75R16 ARMSTRONG TRU-TRAC H/T 123/120S 10PLY 65K+ ROAD HAZARD',149.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC-HT.jpg','{\"Size\": \"225/45R18\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Load Index\": \"123\", \"Road-Hazard\": \"Traction\", \"Temperature\": \"Speed Rating S\", \"Vehicle Type\": \"Highway Terrain\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(160,'1200043098','225/45R18 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ROAD HAZARD','225/45R18 ARMSTRONG BLU-TRAC HP 95W XL M+S 340-A-A 45K+ROAD HAZARD',93.59,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(161,'1200063258','245/50R18 ARMSTRONG BLU-TRAC HP 104W XL M+S 340-A-A 45K+ROAD HAZARD','245/50R18 ARMSTRONG BLU-TRAC HP 104W XL M+S 340-A-A 45K+ROAD HAZARD',103.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(162,'1200046717','275/60R20 ARMSTRONG TRU-TRAC SU 115H M+S 440-A-A 65K+ ROAD HAZARD','275/60R20 ARMSTRONG TRU-TRAC SU 115H M+S 440-A-A 65K+ ROAD HAZARD',166.39,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"255/65R18\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"115\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(163,'1200063449','255/65R18 ARMSTRONG TRU-TRAC SU 111H M+S 440-A-A 65K+ROAD HAZARD','255/65R18 ARMSTRONG TRU-TRAC SU 111H M+S 440-A-A 65K+ROAD HAZARD',124.79,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"235/45R19\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"111\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"H\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(164,'1200063257','235/45R19 ARMSTRONG BLU-TRAC HP 99Y M+S 340-A-A 45K+ROAD HAZARD','235/45R19 ARMSTRONG BLU-TRAC HP 99Y M+S 340-A-A 45K+ROAD HAZARD',124.79,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(165,'1200063447','255/55R20 ARMSTRONG TRU-TRAC SU 110Y XL M+S 440-A-A 65K+ROAD HAZARD','255/55R20 ARMSTRONG TRU-TRAC SU 110Y XL M+S 440-A-A 65K+ROAD HAZARD',135.19,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"315/35R22\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"110\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"Y\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(166,'1200060617','315/35R22 ARMSTRONG TRU-TRAC SU 111Y XL M+S 440-A-A 65K+ROAD HAZARD','315/35R22 ARMSTRONG TRU-TRAC SU 111Y XL M+S 440-A-A 65K+ROAD HAZARD',166.39,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"265/35R18\", \"Models\": \"TRU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"111\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"Y\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',1,2,2,'2026-12-11 09:51:45.607','2026-12-11 09:51:45.607',NULL),(167,'1200063259','265/35R18 ARMSTRONG BLU-TRAC HP 97Y XL M+S 340-A-A 45K+ROAD HAZARD','265/35R18 ARMSTRONG BLU-TRAC HP 97Y XL M+S 340-A-A 45K+ROAD HAZARD',99.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',0,2,2,'2026-12-11 09:51:45.607','2026-12-11 22:08:56.000',NULL),(168,'1200063253','205/40R18 ARMSTRONG BLU-TRAC HP 86Y XL M+S 340-A-A 45K+ROAD HAZARD','205/40R18 ARMSTRONG BLU-TRAC HP 86Y XL M+S 340-A-A 45K+ROAD HAZARD',99.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Size\": \"Models\", \"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',0,2,2,'2026-12-11 09:51:45.607','2026-12-11 22:08:48.000',NULL),(169,'1200060621','245/45R20 ARMSTRONG BLU-TRAC SU 103Y XL M+S 440-A-A 65K+ ROAD HAZARD','245/45R20 ARMSTRONG BLU-TRAC SU 103Y XL M+S 440-A-A 65K+ ROAD HAZARD',109.99,'USD','ARMSTRONG','Tire','[\"Tire\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/TRU-TRAC','{\"Size\": \"275/35R21\", \"Models\": \"BLU-TRAC\", \"Season\": \"All Season\", \"Traction\": \"A\", \"Load Index\": \"103\", \"Tread-Wear\": \"440-A-A\", \"Road-Hazard\": \"Yes\", \"Temperature\": \"A\", \"Speed Rating\": \"Y\", \"Vehicle Type\": \"Sports Utility\", \"Mileage Warranty\": \"65K\"}',0,2,2,'2026-12-11 09:51:45.607','2026-12-11 10:16:52.082',NULL),(170,'1200060612','275/35R21 ARMSTRONG BLU-TRAC HP 103Y XL M+S 340-A-A 45K+ ROAD HAZARD','275/35R21 ARMSTRONG BLU-TRAC HP 103Y XL M+S 340-A-A 45K+ ROAD HAZARD',149.99,'USD','ARMSTRONG','Tire','[\"Tirr\"]','https://gotwm.tirevault.net/Portals/20/WebSyncImages/BLU-TRAC-HP.jpg','{\"Models\": \"Load Index\", \"Season\": \"All Season\", \"Traction\": \"Road-Hazard Yes\", \"Tread-Wear\": \"Traction A\", \"Road-Hazard\": \"Mileage Warranty 45K\", \"Temperature\": \"Tread-Wear\", \"Vehicle Type\": \"High Performance Size\"}',0,2,2,'2026-12-11 09:51:45.607','2026-12-11 10:16:34.854',NULL),(171,'4567','wheel',NULL,47.00,'USD','my','Tire','[\"Tir\"]',NULL,'{\"Size\": \"all\", \"Models\": \"all\", \"Season\": \"all\", \"Vehicle Type\": \"all\"}',0,2,2,'2026-12-11 09:55:34.610','2026-12-11 10:10:50.260',NULL),(172,'6789','yui',NULL,52.00,'USD',NULL,'Tire','[\"Tire\"]',NULL,'{}',1,2,2,'2026-12-11 22:09:28.515','2026-12-11 22:09:28.515',NULL),(173,'7890','kareem',NULL,25.00,'USD','ARMSTRONG','Tire','[]',NULL,'{}',1,2,2,'2026-12-19 14:14:31.612','2026-12-19 14:14:31.612',NULL),(174,'78906','uiop',NULL,23.00,'USD',NULL,'Tire','[]',NULL,'{}',1,2,2,'2026-12-19 14:23:11.778','2026-12-19 14:23:11.778',NULL),(175,'4577','cycle',NULL,82.00,'USD','BRIDGESTONE','industrial Tyre','[]',NULL,'{\"Season\": \"summer season\"}',1,2,2,'2026-12-19 16:06:32.297','2026-12-26 14:10:31.000',NULL);
/*!40000 ALTER TABLE `inventory_products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_purchase_items`
--

DROP TABLE IF EXISTS `inventory_purchase_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_purchase_items` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `purchase_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  `warehouse_id` bigint NOT NULL,
  `bin_id` bigint NOT NULL,
  `quantity` bigint NOT NULL,
  `unit_cost` decimal(14,2) NOT NULL,
  `discount_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `tax_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `line_total` decimal(14,2) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_purchase_items_purchase` (`purchase_id`),
  KEY `idx_purchase_items_product` (`product_id`),
  KEY `idx_purchase_items_bin` (`bin_id`),
  KEY `fk_purchase_item_warehouse` (`warehouse_id`),
  CONSTRAINT `fk_purchase_item_bin` FOREIGN KEY (`bin_id`) REFERENCES `warehouse_bins` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_item_product` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_item_purchase` FOREIGN KEY (`purchase_id`) REFERENCES `inventory_purchases` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_item_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_purchase_item_cost` CHECK ((`unit_cost` >= 0)),
  CONSTRAINT `chk_purchase_item_discount` CHECK ((`discount_amount` >= 0)),
  CONSTRAINT `chk_purchase_item_quantity` CHECK ((`quantity` > 0)),
  CONSTRAINT `chk_purchase_item_tax` CHECK ((`tax_amount` >= 0)),
  CONSTRAINT `chk_purchase_item_total` CHECK ((`line_total` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_purchase_items`
--

LOCK TABLES `inventory_purchase_items` WRITE;
/*!40000 ALTER TABLE `inventory_purchase_items` DISABLE KEYS */;
INSERT INTO `inventory_purchase_items` VALUES (1,1,172,1,1,2,52.00,0.00,0.00,104.00,'2026-12-18 12:49:53.989'),(2,2,175,4,7,11,36.00,0.00,0.00,396.00,'2026-12-20 15:39:27.587'),(3,3,175,1,2,5,9.00,0.00,0.00,45.00,'2026-12-20 15:42:30.621'),(4,4,175,3,6,8,0.00,0.00,0.00,0.00,'2026-12-22 11:55:27.909'),(5,5,175,1,1,14,21.00,0.00,0.00,294.00,'2026-12-22 12:53:53.708'),(6,6,175,2,4,7,35.00,0.00,0.00,245.00,'2026-12-22 20:28:30.855'),(7,7,175,1,2,15,14.00,0.00,0.00,210.00,'2026-12-24 11:24:37.137'),(8,8,175,2,4,11,78.00,0.00,0.00,858.00,'2026-12-24 14:08:23.296');
/*!40000 ALTER TABLE `inventory_purchase_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_purchase_movement_links`
--

DROP TABLE IF EXISTS `inventory_purchase_movement_links`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_purchase_movement_links` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `purchase_id` bigint NOT NULL,
  `purchase_item_id` bigint DEFAULT NULL,
  `movement_id` bigint NOT NULL,
  `movement_role` enum('RECEIVE','REVERSAL') NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_purchase_movement` (`movement_id`),
  KEY `idx_purchase_movement_purchase` (`purchase_id`),
  KEY `idx_purchase_movement_item` (`purchase_item_id`),
  CONSTRAINT `fk_purchase_movement_item` FOREIGN KEY (`purchase_item_id`) REFERENCES `inventory_purchase_items` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_purchase_movement_purchase` FOREIGN KEY (`purchase_id`) REFERENCES `inventory_purchases` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_purchase_movement_links`
--

LOCK TABLES `inventory_purchase_movement_links` WRITE;
/*!40000 ALTER TABLE `inventory_purchase_movement_links` DISABLE KEYS */;
INSERT INTO `inventory_purchase_movement_links` VALUES (1,1,1,14,'RECEIVE','2026-12-18 12:49:54.038'),(2,2,2,17,'RECEIVE','2026-12-20 15:39:27.647'),(3,3,3,18,'RECEIVE','2026-12-20 15:42:30.644'),(4,3,3,19,'REVERSAL','2026-12-20 15:42:46.567'),(5,4,4,26,'RECEIVE','2026-12-22 11:55:27.934'),(6,5,5,27,'RECEIVE','2026-12-22 12:53:53.739'),(7,6,6,31,'RECEIVE','2026-12-22 20:28:30.934'),(8,7,7,33,'RECEIVE','2026-12-24 11:24:37.225'),(9,8,8,35,'RECEIVE','2026-12-24 14:08:23.409');
/*!40000 ALTER TABLE `inventory_purchase_movement_links` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_purchase_payments`
--

DROP TABLE IF EXISTS `inventory_purchase_payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_purchase_payments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `purchase_id` bigint NOT NULL,
  `payment_date` date NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `payment_method` varchar(40) NOT NULL,
  `reference` varchar(150) DEFAULT NULL,
  `notes` text,
  `created_by` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_purchase_payments_purchase` (`purchase_id`),
  KEY `idx_purchase_payments_date` (`payment_date`),
  KEY `fk_purchase_payment_user` (`created_by`),
  CONSTRAINT `fk_purchase_payment_purchase` FOREIGN KEY (`purchase_id`) REFERENCES `inventory_purchases` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_payment_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_purchase_payment_amount` CHECK ((`amount` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_purchase_payments`
--

LOCK TABLES `inventory_purchase_payments` WRITE;
/*!40000 ALTER TABLE `inventory_purchase_payments` DISABLE KEYS */;
INSERT INTO `inventory_purchase_payments` VALUES (1,1,'2026-12-18',17.00,'CHEQUE',NULL,NULL,2,'2026-12-18 12:50:19.247'),(2,1,'2026-12-20',34.00,'BANK_TRANSFER',NULL,NULL,2,'2026-12-20 15:25:37.901'),(3,1,'2026-12-20',53.00,'BANK_TRANSFER',NULL,NULL,2,'2026-12-20 15:26:20.857'),(4,2,'2026-12-20',100.00,'BANK_TRANSFER',NULL,NULL,2,'2026-12-20 15:40:15.917'),(5,2,'2026-12-20',296.00,'BANK_TRANSFER',NULL,NULL,2,'2026-12-20 15:40:24.093'),(6,5,'2026-12-22',286.00,'BANK_TRANSFER',NULL,NULL,2,'2026-12-22 12:54:31.790'),(7,5,'2026-12-22',8.00,'BANK_TRANSFER',NULL,NULL,2,'2026-12-22 12:54:39.553'),(8,6,'2026-12-22',245.00,'BANK_TRANSFER',NULL,NULL,2,'2026-12-22 20:29:11.777'),(9,7,'2026-12-24',210.00,'BANK_TRANSFER',NULL,NULL,2,'2026-12-24 11:25:02.584'),(10,8,'2026-12-24',858.00,'BANK_TRANSFER',NULL,NULL,2,'2026-12-24 14:08:46.216');
/*!40000 ALTER TABLE `inventory_purchase_payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_purchase_return_items`
--

DROP TABLE IF EXISTS `inventory_purchase_return_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_purchase_return_items` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `return_id` bigint NOT NULL,
  `purchase_item_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  `warehouse_id` bigint NOT NULL,
  `bin_id` bigint NOT NULL,
  `quantity` decimal(14,3) NOT NULL,
  `unit_cost` decimal(14,2) NOT NULL,
  `line_total` decimal(14,2) NOT NULL,
  `movement_id` bigint NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_purchase_return_item_movement` (`movement_id`),
  KEY `idx_purchase_return_items_return` (`return_id`),
  KEY `idx_purchase_return_items_purchase_item` (`purchase_item_id`),
  KEY `idx_purchase_return_items_product` (`product_id`),
  KEY `fk_purchase_return_item_warehouse` (`warehouse_id`),
  KEY `fk_purchase_return_item_bin` (`bin_id`),
  CONSTRAINT `fk_purchase_return_item_bin` FOREIGN KEY (`bin_id`) REFERENCES `warehouse_bins` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_return_item_movement` FOREIGN KEY (`movement_id`) REFERENCES `inventory_stock_movements` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_return_item_product` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_return_item_purchase_item` FOREIGN KEY (`purchase_item_id`) REFERENCES `inventory_purchase_items` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_return_item_return` FOREIGN KEY (`return_id`) REFERENCES `inventory_purchase_returns` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_return_item_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_purchase_return_item_cost` CHECK ((`unit_cost` >= 0)),
  CONSTRAINT `chk_purchase_return_item_quantity` CHECK ((`quantity` > 0)),
  CONSTRAINT `chk_purchase_return_item_total` CHECK ((`line_total` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_purchase_return_items`
--

LOCK TABLES `inventory_purchase_return_items` WRITE;
/*!40000 ALTER TABLE `inventory_purchase_return_items` DISABLE KEYS */;
INSERT INTO `inventory_purchase_return_items` VALUES (1,1,2,175,4,7,2.000,36.00,72.00,23,'2026-12-22 11:32:20.570'),(2,2,5,175,1,1,4.000,21.00,84.00,28,'2026-12-22 14:07:19.269'),(3,3,5,175,1,1,2.000,21.00,42.00,29,'2026-12-22 14:08:19.209'),(4,4,8,175,2,4,4.000,78.00,312.00,38,'2026-12-24 14:56:48.330');
/*!40000 ALTER TABLE `inventory_purchase_return_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_purchase_returns`
--

DROP TABLE IF EXISTS `inventory_purchase_returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_purchase_returns` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `return_number` varchar(80) NOT NULL,
  `purchase_id` bigint NOT NULL,
  `vendor_id` bigint NOT NULL,
  `warehouse_id` bigint NOT NULL,
  `return_date` date NOT NULL,
  `reason` varchar(50) NOT NULL,
  `settlement` enum('SUPPLIER_CREDIT','PAYABLE_ADJUSTMENT','REFUND') NOT NULL,
  `total_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `notes` text,
  `created_by` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_purchase_return_number` (`return_number`),
  KEY `idx_purchase_returns_purchase` (`purchase_id`),
  KEY `idx_purchase_returns_vendor` (`vendor_id`),
  KEY `idx_purchase_returns_date` (`return_date`),
  KEY `fk_purchase_return_warehouse` (`warehouse_id`),
  KEY `fk_purchase_return_user` (`created_by`),
  CONSTRAINT `fk_purchase_return_purchase` FOREIGN KEY (`purchase_id`) REFERENCES `inventory_purchases` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_return_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_purchase_return_vendor` FOREIGN KEY (`vendor_id`) REFERENCES `inventory_vendors` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_return_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_purchase_return_total` CHECK ((`total_amount` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_purchase_returns`
--

LOCK TABLES `inventory_purchase_returns` WRITE;
/*!40000 ALTER TABLE `inventory_purchase_returns` DISABLE KEYS */;
INSERT INTO `inventory_purchase_returns` VALUES (1,'PR-20261222-5ABE12FC',2,2,4,'2026-12-22','DAMAGED','SUPPLIER_CREDIT',72.00,NULL,2,'2026-12-22 11:32:20.531'),(2,'PR-20261222-52B12161',5,1,1,'2026-12-22','DAMAGED','SUPPLIER_CREDIT',84.00,NULL,2,'2026-12-22 14:07:19.245'),(3,'PR-20261222-A7A727A3',5,1,1,'2026-12-22','DAMAGED','SUPPLIER_CREDIT',42.00,NULL,2,'2026-12-22 14:08:19.191'),(4,'PR-20261224-F04118ED',8,2,2,'2026-12-24','DAMAGED','SUPPLIER_CREDIT',312.00,NULL,2,'2026-12-24 14:56:48.312');
/*!40000 ALTER TABLE `inventory_purchase_returns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_purchases`
--

DROP TABLE IF EXISTS `inventory_purchases`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_purchases` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `invoice_number` varchar(80) NOT NULL,
  `vendor_id` bigint NOT NULL,
  `supplier_invoice_number` varchar(100) DEFAULT NULL,
  `purchase_date` date NOT NULL,
  `due_date` date DEFAULT NULL,
  `warehouse_id` bigint NOT NULL,
  `subtotal` decimal(14,2) NOT NULL DEFAULT '0.00',
  `discount_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `tax_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `grand_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `amount_paid` decimal(14,2) NOT NULL DEFAULT '0.00',
  `balance_due` decimal(14,2) NOT NULL DEFAULT '0.00',
  `currency` varchar(3) NOT NULL DEFAULT 'USD',
  `status` enum('DRAFT','CONFIRMED','CANCELLED') NOT NULL DEFAULT 'DRAFT',
  `payment_status` enum('UNPAID','PARTIAL','PAID') NOT NULL DEFAULT 'UNPAID',
  `notes` text,
  `created_by` bigint DEFAULT NULL,
  `updated_by` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inventory_purchases_invoice` (`invoice_number`),
  UNIQUE KEY `uq_inventory_purchase_vendor_invoice` (`vendor_id`,`supplier_invoice_number`),
  KEY `idx_inventory_purchases_vendor` (`vendor_id`),
  KEY `idx_inventory_purchases_date` (`purchase_date`),
  KEY `idx_inventory_purchases_status` (`status`),
  KEY `idx_inventory_purchases_warehouse` (`warehouse_id`),
  KEY `fk_purchase_created_by` (`created_by`),
  KEY `fk_purchase_updated_by` (`updated_by`),
  CONSTRAINT `fk_purchase_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_purchase_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_purchase_vendor` FOREIGN KEY (`vendor_id`) REFERENCES `inventory_vendors` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_purchase_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_purchase_totals` CHECK (((`subtotal` >= 0) and (`discount_total` >= 0) and (`tax_total` >= 0) and (`grand_total` >= 0) and (`amount_paid` >= 0) and (`balance_due` >= 0)))
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_purchases`
--

LOCK TABLES `inventory_purchases` WRITE;
/*!40000 ALTER TABLE `inventory_purchases` DISABLE KEYS */;
INSERT INTO `inventory_purchases` VALUES (1,'PUR-1797580028178',1,NULL,'2026-12-18',NULL,1,104.00,0.00,0.00,104.00,104.00,0.00,'USD','CONFIRMED','PAID',NULL,2,2,'2026-12-18 12:49:53.983','2026-12-20 15:26:20.862'),(2,'PUR-1797763114761',2,NULL,'2026-12-20',NULL,4,396.00,0.00,0.00,396.00,396.00,0.00,'USD','CONFIRMED','PAID',NULL,2,2,'2026-12-20 15:39:27.580','2026-12-20 15:40:24.097'),(3,'PUR-1797763269903',2,NULL,'2026-12-20',NULL,1,45.00,0.00,0.00,45.00,0.00,45.00,'USD','CANCELLED','UNPAID',NULL,2,2,'2026-12-20 15:42:30.615','2026-12-20 15:42:46.569'),(4,'PUR-1797922445315',2,NULL,'2026-12-22',NULL,3,0.00,0.00,0.00,0.00,0.00,0.00,'USD','CONFIRMED','UNPAID',NULL,2,2,'2026-12-22 11:55:27.903','2026-12-22 11:55:27.903'),(5,'PUR-1797925495191',1,NULL,'2026-12-22',NULL,1,294.00,0.00,0.00,294.00,294.00,0.00,'USD','CONFIRMED','PAID',NULL,2,2,'2026-12-22 12:53:53.697','2026-12-22 12:54:39.556'),(6,'PUR-1797953202959',4,NULL,'2026-12-22',NULL,2,245.00,0.00,0.00,245.00,245.00,0.00,'USD','CONFIRMED','PAID',NULL,2,2,'2026-12-22 20:28:30.822','2026-12-22 20:29:11.783'),(7,'PUR-1798093403297',4,NULL,'2026-12-24',NULL,1,210.00,0.00,0.00,210.00,210.00,0.00,'GBP','CONFIRMED','PAID',NULL,2,2,'2026-12-24 11:24:37.127','2026-12-24 11:25:02.587'),(8,'PUR-1798103208591',2,NULL,'2026-12-24',NULL,2,858.00,0.00,0.00,858.00,858.00,0.00,'USD','CONFIRMED','PAID',NULL,2,2,'2026-12-24 14:08:23.277','2026-12-24 14:08:46.220');
/*!40000 ALTER TABLE `inventory_purchases` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_sale_cost_allocations`
--

DROP TABLE IF EXISTS `inventory_sale_cost_allocations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_sale_cost_allocations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `sale_id` bigint NOT NULL,
  `sale_item_id` bigint NOT NULL,
  `cost_layer_id` bigint NOT NULL,
  `quantity` decimal(14,3) NOT NULL,
  `unit_cost` decimal(14,4) NOT NULL,
  `total_cost` decimal(14,2) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_sale_cost_sale` (`sale_id`),
  KEY `idx_sale_cost_item` (`sale_item_id`),
  KEY `idx_sale_cost_layer` (`cost_layer_id`),
  CONSTRAINT `fk_sale_cost_item` FOREIGN KEY (`sale_item_id`) REFERENCES `inventory_sale_items` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sale_cost_layer` FOREIGN KEY (`cost_layer_id`) REFERENCES `inventory_cost_layers` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sale_cost_sale` FOREIGN KEY (`sale_id`) REFERENCES `inventory_sales` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_sale_cost_values` CHECK (((`quantity` > 0) and (`unit_cost` >= 0) and (`total_cost` >= 0)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_sale_cost_allocations`
--

LOCK TABLES `inventory_sale_cost_allocations` WRITE;
/*!40000 ALTER TABLE `inventory_sale_cost_allocations` DISABLE KEYS */;
/*!40000 ALTER TABLE `inventory_sale_cost_allocations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_sale_items`
--

DROP TABLE IF EXISTS `inventory_sale_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_sale_items` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `sale_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  `warehouse_id` bigint NOT NULL,
  `bin_id` bigint NOT NULL,
  `quantity` decimal(14,3) NOT NULL,
  `unit_price` decimal(14,2) NOT NULL,
  `discount_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `line_total` decimal(14,2) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_inventory_sale_items_sale` (`sale_id`),
  KEY `idx_inventory_sale_items_product` (`product_id`),
  KEY `idx_inventory_sale_items_warehouse` (`warehouse_id`),
  KEY `idx_inventory_sale_items_bin` (`bin_id`),
  CONSTRAINT `inventory_sale_items_bin_fkey` FOREIGN KEY (`bin_id`) REFERENCES `warehouse_bins` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_sale_items_product_fkey` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_sale_items_sale_fkey` FOREIGN KEY (`sale_id`) REFERENCES `inventory_sales` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_sale_items_warehouse_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_sale_items_values_check` CHECK (((`quantity` > 0) and (`unit_price` >= 0) and (`discount_amount` >= 0) and (`line_total` >= 0)))
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_sale_items`
--

LOCK TABLES `inventory_sale_items` WRITE;
/*!40000 ALTER TABLE `inventory_sale_items` DISABLE KEYS */;
INSERT INTO `inventory_sale_items` VALUES (1,1,172,1,1,1.000,52.00,0.00,52.00,'2026-12-14 14:56:01.449'),(2,2,172,2,4,3.000,52.00,0.00,156.00,'2026-12-15 15:28:32.224'),(3,3,172,3,5,100.000,52.00,0.00,5200.00,'2026-12-18 10:36:32.873'),(4,4,172,2,4,1.000,52.00,0.00,52.00,'2026-12-18 11:49:28.894'),(5,5,172,2,4,1.000,52.00,0.00,52.00,'2026-12-19 10:35:09.429'),(6,6,174,2,4,1.000,25.00,0.00,25.00,'2026-12-19 15:38:13.220'),(7,7,175,4,7,6.000,27.00,0.00,162.00,'2026-12-20 15:45:12.183'),(8,8,175,4,7,2.000,25.00,0.00,50.00,'2026-12-20 16:40:26.825'),(9,9,175,1,2,1.000,23.00,0.00,23.00,'2026-12-22 11:37:27.683'),(10,10,175,3,6,3.000,23.00,0.00,69.00,'2026-12-22 15:52:17.409'),(11,11,175,1,2,4.000,44.00,0.00,176.00,'2026-12-24 13:01:56.696'),(12,12,175,1,2,2.000,53.00,0.00,106.00,'2026-12-24 14:17:52.384');
/*!40000 ALTER TABLE `inventory_sale_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_sales`
--

DROP TABLE IF EXISTS `inventory_sales`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_sales` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `invoice_number` varchar(50) NOT NULL,
  `customer_name` varchar(180) NOT NULL,
  `customer_phone` varchar(50) DEFAULT NULL,
  `customer_email` varchar(180) DEFAULT NULL,
  `sale_date` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `subtotal` decimal(14,2) NOT NULL DEFAULT '0.00',
  `discount_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `grand_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `currency` varchar(3) NOT NULL DEFAULT 'USD',
  `notes` text,
  `status` varchar(20) NOT NULL DEFAULT 'COMPLETED',
  `created_by` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `customer_id` bigint DEFAULT NULL,
  `payment_account_id` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `inventory_sales_invoice_unique` (`invoice_number`),
  KEY `idx_inventory_sales_date` (`sale_date`),
  KEY `idx_inventory_sales_customer` (`customer_name`),
  KEY `idx_inventory_sales_created_by` (`created_by`),
  KEY `idx_inventory_sales_customer_id` (`customer_id`),
  KEY `idx_inventory_sales_payment_account_id` (`payment_account_id`),
  CONSTRAINT `fk_inventory_sales_payment_account` FOREIGN KEY (`payment_account_id`) REFERENCES `chart_of_accounts` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `inventory_sales_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_sales_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_sales_amounts_check` CHECK (((`subtotal` >= 0) and (`discount_total` >= 0) and (`grand_total` >= 0))),
  CONSTRAINT `inventory_sales_status_check` CHECK ((`status` in (_utf8mb4'COMPLETED',_utf8mb4'VOIDED')))
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_sales`
--

LOCK TABLES `inventory_sales` WRITE;
/*!40000 ALTER TABLE `inventory_sales` DISABLE KEYS */;
INSERT INTO `inventory_sales` VALUES (1,'INV-1797242161421-FB9AA6','ali','12345677','lop@gmail.com','2026-12-14 14:56:01.431',52.00,0.00,52.00,'USD',NULL,'COMPLETED',2,'2026-12-14 14:56:01.431',NULL,NULL),(2,'INV-1797330512212-150DE5','ali','12345677','lop@gmail.com','2026-12-15 15:28:32.220',156.00,0.00,156.00,'USD',NULL,'COMPLETED',2,'2026-12-15 15:28:32.220',NULL,NULL),(3,'INV-1797572192852-9A90CB','ali','12345677','lop@gmail.com','2026-12-18 10:36:32.859',5200.00,0.00,5200.00,'USD',NULL,'COMPLETED',2,'2026-12-18 10:36:32.859',NULL,NULL),(4,'INV-1797576568888-B234B6','ali','12345677','lop@gmail.com','2026-12-18 11:49:28.891',52.00,0.00,52.00,'USD',NULL,'COMPLETED',2,'2026-12-18 11:49:28.891',NULL,NULL),(5,'INV-1797658509417-89689B','ali','12345677','lop@gmail.com','2026-12-19 10:35:09.423',52.00,0.00,52.00,'USD',NULL,'COMPLETED',2,'2026-12-19 10:35:09.423',NULL,NULL),(6,'INV-1797676693209-AF4672','ali','12345677','lop@gmail.com','2026-12-19 15:38:13.212',25.00,0.00,25.00,'USD',NULL,'COMPLETED',2,'2026-12-19 15:38:13.212',NULL,NULL),(7,'INV-1797763512175-019750','ali','12345677','lop@gmail.com','2026-12-20 15:45:12.179',162.00,0.00,162.00,'USD',NULL,'COMPLETED',2,'2026-12-20 15:45:12.179',NULL,NULL),(8,'INV-1797766826814-7399AD','rahim','12345677','rahim@gmail.com','2026-12-20 16:40:26.820',50.00,0.00,50.00,'USD',NULL,'COMPLETED',2,'2026-12-20 16:40:26.820',NULL,NULL),(9,'INV-1797921447675-46BC2B','aslam','0987654321','my@gmail.com','2026-12-22 11:37:27.679',23.00,0.00,23.00,'USD',NULL,'COMPLETED',2,'2026-12-22 11:37:27.679',4,NULL),(10,'INV-1797936737404-144DC5','aslam','12345','aslam@gmail.com','2026-12-22 15:52:17.406',69.00,0.00,69.00,'USD',NULL,'COMPLETED',2,'2026-12-22 15:52:17.406',3,26),(11,'INV-1798099316690-6017F4','aslam','12345','aslam@gmail.com','2026-12-24 13:01:56.692',176.00,0.00,176.00,'USD',NULL,'COMPLETED',2,'2026-12-24 13:01:56.692',3,21),(12,'INV-1798103872346-E12B09','rahim','12345677','rahim@gmail.com','2026-12-24 14:17:52.349',106.00,0.00,106.00,'USD',NULL,'COMPLETED',2,'2026-12-24 14:17:52.349',2,87);
/*!40000 ALTER TABLE `inventory_sales` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_stock`
--

DROP TABLE IF EXISTS `inventory_stock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_stock` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `product_id` bigint NOT NULL,
  `warehouse_id` bigint NOT NULL,
  `quantity_on_hand` decimal(14,3) NOT NULL DEFAULT '0.000',
  `quantity_reserved` decimal(14,3) NOT NULL DEFAULT '0.000',
  `quantity_available` decimal(14,3) GENERATED ALWAYS AS ((`quantity_on_hand` - `quantity_reserved`)) STORED,
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `inventory_stock_product_warehouse_unique` (`product_id`,`warehouse_id`),
  KEY `idx_inventory_stock_warehouse` (`warehouse_id`),
  CONSTRAINT `inventory_stock_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_stock_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_stock_quantity_on_hand_check` CHECK ((`quantity_on_hand` >= 0)),
  CONSTRAINT `inventory_stock_quantity_reserved_check` CHECK ((`quantity_reserved` >= 0)),
  CONSTRAINT `inventory_stock_reserved_check` CHECK ((`quantity_reserved` <= `quantity_on_hand`))
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_stock`
--

LOCK TABLES `inventory_stock` WRITE;
/*!40000 ALTER TABLE `inventory_stock` DISABLE KEYS */;
INSERT INTO `inventory_stock` (`id`, `product_id`, `warehouse_id`, `quantity_on_hand`, `quantity_reserved`, `updated_at`) VALUES (1,172,1,41.000,0.000,'2026-12-18 12:49:54.014'),(2,172,2,123.000,0.000,'2026-12-12 14:36:11.000'),(3,166,2,56.000,0.000,'2026-12-15 11:00:09.654'),(7,172,3,1068.000,0.000,'2026-12-17 12:13:35.000'),(10,174,2,49.000,0.000,'2026-12-19 14:23:11.795'),(11,175,4,1.000,0.000,'2026-12-22 11:32:20.548'),(12,175,1,21.000,0.000,'2026-12-24 14:55:53.000'),(15,175,3,5.000,0.000,'2026-12-22 11:55:27.924'),(17,175,2,14.000,0.000,'2026-12-24 14:56:48.320');
/*!40000 ALTER TABLE `inventory_stock` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_stock_movements`
--

DROP TABLE IF EXISTS `inventory_stock_movements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_stock_movements` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `product_id` bigint NOT NULL,
  `warehouse_id` bigint NOT NULL,
  `movement_type` varchar(30) NOT NULL,
  `quantity_change` decimal(14,3) NOT NULL,
  `quantity_before` decimal(14,3) NOT NULL,
  `quantity_after` decimal(14,3) NOT NULL,
  `reference` varchar(150) DEFAULT NULL,
  `transfer_reference` char(36) DEFAULT NULL,
  `notes` text,
  `created_by` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `request_key` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `inventory_stock_movements_request_key_unique` (`request_key`),
  KEY `idx_inventory_movements_created_at` (`created_at`),
  KEY `idx_inventory_movements_product` (`product_id`,`created_at`),
  KEY `idx_inventory_movements_warehouse` (`warehouse_id`,`created_at`),
  KEY `inventory_stock_movements_created_by_fkey` (`created_by`),
  CONSTRAINT `inventory_stock_movements_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `inventory_stock_movements_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_stock_movements_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `inventory_stock_movements_movement_type_check` CHECK ((`movement_type` in (_utf8mb4'RECEIVE',_utf8mb4'ISSUE',_utf8mb4'ADJUSTMENT',_utf8mb4'TRANSFER_IN',_utf8mb4'TRANSFER_OUT'))),
  CONSTRAINT `inventory_stock_movements_quantity_change_check` CHECK ((`quantity_change` <> 0))
) ENGINE=InnoDB AUTO_INCREMENT=39 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_stock_movements`
--

LOCK TABLES `inventory_stock_movements` WRITE;
/*!40000 ALTER TABLE `inventory_stock_movements` DISABLE KEYS */;
INSERT INTO `inventory_stock_movements` VALUES (1,172,1,'RECEIVE',50.000,0.000,50.000,NULL,NULL,NULL,2,'2026-12-12 12:53:32.591','07b887d1-3687-4867-a3b0-0ae3031ff6ca'),(2,172,1,'TRANSFER_OUT',-10.000,50.000,40.000,'TRF-1797068163608-4909129D','4909129d-c057-47d8-9a84-69d419e95745','Warehouse transfer',2,'2026-12-12 14:36:11.786',NULL),(3,172,2,'TRANSFER_IN',10.000,0.000,10.000,'TRF-1797068163608-4909129D','4909129d-c057-47d8-9a84-69d419e95745','Warehouse transfer',2,'2026-12-12 14:36:11.789',NULL),(4,172,1,'ISSUE',-1.000,40.000,39.000,'INV-1797242161421-FB9AA6',NULL,'Sale to ali',2,'2026-12-14 14:56:01.458','f9c23865-3d55-4fc0-a15f-ef313b3705d7'),(5,166,2,'RECEIVE',56.000,0.000,56.000,NULL,NULL,NULL,2,'2026-12-15 11:00:09.673','bbc54d35-eea5-4e3d-bc95-d8679dc91ba7'),(6,172,2,'RECEIVE',75.000,10.000,85.000,NULL,NULL,NULL,2,'2026-12-15 11:04:13.540','138e9799-8b64-4c78-a94c-5eddcca12fdb'),(7,172,2,'RECEIVE',23.000,85.000,108.000,NULL,NULL,NULL,2,'2026-12-15 11:12:24.059','bdd24d9f-cd75-41de-89bd-c813f45f6e65'),(8,172,2,'RECEIVE',20.000,108.000,128.000,NULL,NULL,NULL,2,'2026-12-15 14:26:19.559','9cfddeda-d3cd-430f-abd3-80843d31bd1d'),(9,172,2,'ISSUE',-3.000,128.000,125.000,'INV-1797330512212-150DE5',NULL,'Sale to ali',2,'2026-12-15 15:28:32.229','f998b292-f2a2-45d5-962c-c5f55db1790e'),(10,172,3,'RECEIVE',1001.000,0.000,1001.000,NULL,NULL,NULL,2,'2026-12-17 11:54:52.729','701a39ba-b1fc-4009-a873-29251837986d'),(11,172,3,'ADJUSTMENT',167.000,1001.000,1168.000,NULL,NULL,'{\"reason\":\"reason\",\"bin_id\":\"5\",\"bin_quantity_before\":1001,\"bin_quantity_after\":1168}',2,'2026-12-17 12:13:35.813','696e562c-ff89-4b63-bb91-1029d94b19f1'),(12,172,3,'ISSUE',-100.000,1168.000,1068.000,'INV-1797572192852-9A90CB',NULL,'Sale to ali',2,'2026-12-18 10:36:32.883','dd4d6fd5-b4cf-4f35-a521-9d1e00a5683e'),(13,172,2,'ISSUE',-1.000,125.000,124.000,'INV-1797576568888-B234B6',NULL,'Sale to ali',2,'2026-12-18 11:49:28.897','7ee25941-7f67-49cd-b009-3aaa8d97246c'),(14,172,1,'RECEIVE',2.000,39.000,41.000,'PUR-1797580028178',NULL,'Purchase received: PUR-1797580028178',2,'2026-12-18 12:49:54.030','f42680e0-9ddb-448e-b920-2c0dc791478d'),(15,172,2,'ISSUE',-1.000,124.000,123.000,'INV-1797658509417-89689B',NULL,'Sale to ali',2,'2026-12-19 10:35:09.431','473144d2-ac35-4d85-be0a-d6a8f28d3a82'),(16,174,2,'ISSUE',-1.000,50.000,49.000,'INV-1797676693209-AF4672',NULL,'Sale to ali',2,'2026-12-19 15:38:13.224','52aad985-d1c3-48b8-b54b-7587e55327d6'),(17,175,4,'RECEIVE',11.000,0.000,11.000,'PUR-1797763114761',NULL,'Purchase received: PUR-1797763114761',2,'2026-12-20 15:39:27.621','db326327-86c6-4214-82e7-12eeae5cbaa3'),(18,175,1,'RECEIVE',5.000,0.000,5.000,'PUR-1797763269903',NULL,'Purchase received: PUR-1797763269903',2,'2026-12-20 15:42:30.641','31de818b-d42f-441a-8cce-42958d2dc3e5'),(19,175,1,'ISSUE',-5.000,5.000,0.000,'PUR-1797763269903',NULL,'Purchase cancellation reversal: PUR-1797763269903',2,'2026-12-20 15:42:46.564','80e60e20-bf48-4263-88a0-43eaa6b8510e'),(20,175,4,'ISSUE',-6.000,11.000,5.000,'INV-1797763512175-019750',NULL,'Sale to ali',2,'2026-12-20 15:45:12.186','492353c5-0c55-43cd-b2f9-46783e6f678b'),(21,175,4,'ISSUE',-2.000,5.000,3.000,'INV-1797766826814-7399AD',NULL,'Sale to rahim',2,'2026-12-20 16:40:26.829','7d5360ba-c43b-4c81-82d9-c076024301dc'),(22,175,1,'RECEIVE',1.000,0.000,1.000,'SR-1797832815102-A1FC5D70',NULL,'Sales return for invoice INV-1797766826814-7399AD. Reason: rtt',2,'2026-12-21 11:00:15.139','d862e099-9277-400c-ae3d-406eb5a5eb08'),(23,175,4,'ISSUE',-2.000,3.000,1.000,'PR-20261222-5ABE12FC',NULL,'Purchase return PR-20261222-5ABE12FC; original invoice PUR-1797763114761; reason DAMAGED',2,'2026-12-22 11:32:20.561','84a60838-d75d-4270-b6e6-1eab74bc8b65'),(24,175,1,'ISSUE',-1.000,1.000,0.000,'INV-1797921447675-46BC2B',NULL,'Sale to aslam',2,'2026-12-22 11:37:27.687','ec914f14-48ad-496c-96b9-2642c1b44fa2'),(25,175,1,'RECEIVE',1.000,0.000,1.000,'SR-1797921511708-B643700C',NULL,'Sales return for invoice INV-1797921447675-46BC2B. Reason: yes',2,'2026-12-22 11:38:31.736','c4267e89-61a8-4cc0-80d5-c63ed1903c8f'),(26,175,3,'RECEIVE',8.000,0.000,8.000,'PUR-1797922445315',NULL,'Purchase received: PUR-1797922445315',2,'2026-12-22 11:55:27.931','766a53b7-b447-4cfa-8f06-63d5e884f7ce'),(27,175,1,'RECEIVE',14.000,1.000,15.000,'PUR-1797925495191',NULL,'Purchase received: PUR-1797925495191',2,'2026-12-22 12:53:53.733','0d13dc28-17c7-432a-95e4-eabd0955b543'),(28,175,1,'ISSUE',-4.000,15.000,11.000,'PR-20261222-52B12161',NULL,'Purchase return PR-20261222-52B12161; original invoice PUR-1797925495191; reason DAMAGED',2,'2026-12-22 14:07:19.264','44f428c1-f108-45b4-b19d-91f436ddbedc'),(29,175,1,'ISSUE',-2.000,11.000,9.000,'PR-20261222-A7A727A3',NULL,'Purchase return PR-20261222-A7A727A3; original invoice PUR-1797925495191; reason DAMAGED',2,'2026-12-22 14:08:19.206','f3da7b16-6c1e-4b61-ba71-e2d0872ca99d'),(30,175,3,'ISSUE',-3.000,8.000,5.000,'INV-1797936737404-144DC5',NULL,'Sale to aslam',2,'2026-12-22 15:52:17.413','6e5fd3af-7072-42c9-a3d0-99c27925043a'),(31,175,2,'RECEIVE',7.000,0.000,7.000,'PUR-1797953202959',NULL,'Purchase received: PUR-1797953202959',2,'2026-12-22 20:28:30.924','980c14b6-efd8-4f9a-ac8d-bb57d9c00de3'),(32,175,1,'ADJUSTMENT',2.000,9.000,11.000,NULL,NULL,'{\"reason\":\"ss\",\"bin_id\":\"2\",\"bin_quantity_before\":1,\"bin_quantity_after\":3,\"total_bin_allocated_before\":9,\"total_bin_allocated_after\":11}',2,'2026-12-23 11:52:13.543','d403f7c9-728a-4bbd-bd70-46a02fab0422'),(33,175,1,'RECEIVE',15.000,11.000,26.000,'PUR-1798093403297',NULL,'Purchase received: PUR-1798093403297',2,'2026-12-24 11:24:37.214','140ea45b-0705-4e92-8016-3b9623e60129'),(34,175,1,'ISSUE',-4.000,26.000,22.000,'INV-1798099316690-6017F4',NULL,'Sale to aslam',2,'2026-12-24 13:01:56.700','b8375ba2-da43-4b23-8a9e-e7b30e611a81'),(35,175,2,'RECEIVE',11.000,7.000,18.000,'PUR-1798103208591',NULL,'Purchase received: PUR-1798103208591',2,'2026-12-24 14:08:23.377','15f1c533-0132-410e-9094-40c5b35e7664'),(36,175,1,'ISSUE',-2.000,22.000,20.000,'INV-1798103872346-E12B09',NULL,'Sale to rahim',2,'2026-12-24 14:17:52.392','01d67094-e9b1-4939-a238-c990ecc13c16'),(37,175,1,'RECEIVE',1.000,20.000,21.000,'SR-1798106153118-FFE68669',NULL,'Sales return for invoice INV-1798103872346-E12B09. Reason: nnn',2,'2026-12-24 14:55:53.147','510fa987-fef3-4c6a-ad2d-f39297c95a89'),(38,175,2,'ISSUE',-4.000,18.000,14.000,'PR-20261224-F04118ED',NULL,'Purchase return PR-20261224-F04118ED; original invoice PUR-1798103208591; reason DAMAGED',2,'2026-12-24 14:56:48.327','e91115a1-3515-414f-adf5-9560f6cc833a');
/*!40000 ALTER TABLE `inventory_stock_movements` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_transfer_cost_allocations`
--

DROP TABLE IF EXISTS `inventory_transfer_cost_allocations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_transfer_cost_allocations` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `transfer_reference` char(36) NOT NULL,
  `source_layer_id` bigint NOT NULL,
  `destination_layer_id` bigint NOT NULL,
  `quantity` decimal(14,3) NOT NULL,
  `unit_cost` decimal(14,4) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_transfer_cost_reference` (`transfer_reference`),
  KEY `idx_transfer_source_layer` (`source_layer_id`),
  KEY `idx_transfer_destination_layer` (`destination_layer_id`),
  CONSTRAINT `fk_transfer_destination_layer` FOREIGN KEY (`destination_layer_id`) REFERENCES `inventory_cost_layers` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_transfer_source_layer` FOREIGN KEY (`source_layer_id`) REFERENCES `inventory_cost_layers` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_transfer_cost_values` CHECK (((`quantity` > 0) and (`unit_cost` >= 0)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_transfer_cost_allocations`
--

LOCK TABLES `inventory_transfer_cost_allocations` WRITE;
/*!40000 ALTER TABLE `inventory_transfer_cost_allocations` DISABLE KEYS */;
/*!40000 ALTER TABLE `inventory_transfer_cost_allocations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory_vendors`
--

DROP TABLE IF EXISTS `inventory_vendors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory_vendors` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `vendor_code` varchar(50) DEFAULT NULL,
  `company_name` varchar(180) NOT NULL,
  `contact_person` varchar(150) DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `email` varchar(180) DEFAULT NULL,
  `website` varchar(255) DEFAULT NULL,
  `tax_number` varchar(100) DEFAULT NULL,
  `address` text,
  `city` varchar(100) DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `notes` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inventory_vendor_code` (`vendor_code`),
  KEY `idx_inventory_vendor_name` (`company_name`),
  KEY `idx_inventory_vendor_status` (`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory_vendors`
--

LOCK TABLES `inventory_vendors` WRITE;
/*!40000 ALTER TABLE `inventory_vendors` DISABLE KEYS */;
INSERT INTO `inventory_vendors` VALUES (1,'234','your',NULL,'1234','your@gmail.com',NULL,NULL,NULL,NULL,NULL,NULL,1,2,'2026-12-14 15:36:34.475','2026-12-14 15:36:34.475'),(2,NULL,'saleem','sal','12345','saleem@gmail.com',NULL,NULL,NULL,NULL,NULL,NULL,1,2,'2026-12-20 15:33:24.938','2026-12-20 15:33:24.938'),(3,'1234','this','this','12344','this@gmail.com',NULL,NULL,NULL,'fsd','usa',NULL,1,2,'2026-12-20 20:28:05.249','2026-12-20 20:28:05.249'),(4,'355','rana','1234','2233',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,2,'2026-12-21 18:24:05.051','2026-12-21 18:24:05.051');
/*!40000 ALTER TABLE `inventory_vendors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `journal_entries`
--

DROP TABLE IF EXISTS `journal_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `journal_entries` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `entry_number` varchar(80) NOT NULL,
  `entry_date` date NOT NULL,
  `source_type` varchar(40) NOT NULL,
  `source_id` bigint NOT NULL,
  `source_reference` varchar(100) DEFAULT NULL,
  `description` varchar(500) DEFAULT NULL,
  `status` enum('DRAFT','POSTED','VOIDED') NOT NULL DEFAULT 'POSTED',
  `created_by` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_journal_entry_number` (`entry_number`),
  UNIQUE KEY `uq_journal_source` (`source_type`,`source_id`),
  KEY `idx_journal_entry_date` (`entry_date`),
  KEY `idx_journal_entry_status` (`status`),
  KEY `fk_journal_created_by` (`created_by`),
  CONSTRAINT `fk_journal_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `journal_entries`
--

LOCK TABLES `journal_entries` WRITE;
/*!40000 ALTER TABLE `journal_entries` DISABLE KEYS */;
/*!40000 ALTER TABLE `journal_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `journal_entry_lines`
--

DROP TABLE IF EXISTS `journal_entry_lines`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `journal_entry_lines` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `journal_entry_id` bigint NOT NULL,
  `account_id` bigint unsigned NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `debit` decimal(14,2) NOT NULL DEFAULT '0.00',
  `credit` decimal(14,2) NOT NULL DEFAULT '0.00',
  `line_number` int NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_journal_lines_entry` (`journal_entry_id`),
  KEY `idx_journal_lines_account` (`account_id`),
  CONSTRAINT `fk_journal_line_account` FOREIGN KEY (`account_id`) REFERENCES `chart_of_accounts` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_journal_line_entry` FOREIGN KEY (`journal_entry_id`) REFERENCES `journal_entries` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_journal_line_amounts` CHECK (((`debit` >= 0) and (`credit` >= 0) and (((`debit` > 0) and (`credit` = 0)) or ((`credit` > 0) and (`debit` = 0)))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `journal_entry_lines`
--

LOCK TABLES `journal_entry_lines` WRITE;
/*!40000 ALTER TABLE `journal_entry_lines` DISABLE KEYS */;
/*!40000 ALTER TABLE `journal_entry_lines` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `modules`
--

DROP TABLE IF EXISTS `modules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `modules` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `module_key` varchar(60) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `modules_module_key_key` (`module_key`)
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `modules`
--

LOCK TABLES `modules` WRITE;
/*!40000 ALTER TABLE `modules` DISABLE KEYS */;
INSERT INTO `modules` VALUES (1,'dashboard','Dashboard','ERP overview and KPIs','2026-12-10 07:35:57.596'),(2,'inventory','Inventory','Products and stock management','2026-12-10 07:35:57.596'),(3,'warehouses','Warehouses','Warehouse and rack management','2026-12-10 07:35:57.596'),(4,'barcode','Barcode','QR and barcode operations','2026-12-10 07:35:57.596'),(5,'fitment','Vehicle Fitment','Tyre and vehicle compatibility','2026-12-10 07:35:57.596'),(6,'purchasing','Purchasing','Suppliers and purchase orders','2026-12-10 07:35:57.596'),(7,'sales','Sales','Sales and distributor management','2026-12-10 07:35:57.596'),(8,'woocommerce','WooCommerce','Online store integration','2026-12-10 07:35:57.596'),(9,'accounts','Accounts','Financial management','2026-12-10 07:35:57.596'),(10,'hr','Human Resources','Employees and payroll','2026-12-10 07:35:57.596'),(11,'reports','Reports','Business reports','2026-12-10 07:35:57.596'),(12,'users','User Management','Users, roles and permissions','2026-12-10 07:35:57.596'),(13,'settings','Settings','System configuration','2026-12-10 07:35:57.596'),(16,'chart_of_accounts','Chart of Accounts','Manage and view the chart of accounts','2026-12-23 12:09:20.617'),(17,'accounting_reports','Accounting Reports','View and export accounting reports','2026-12-23 12:09:20.641'),(18,'purchases','Purchases','Manage purchase transactions and records','2026-12-23 20:48:23.552'),(19,'product_pricing','Product Pricing','Manage product pricing and price history','2026-12-24 14:40:49.269');
/*!40000 ALTER TABLE `modules` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `module_id` bigint NOT NULL,
  `action` varchar(30) NOT NULL,
  `description` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `permissions_module_id_action_key` (`module_id`,`action`),
  CONSTRAINT `permissions_module_id_fkey` FOREIGN KEY (`module_id`) REFERENCES `modules` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=116 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permissions`
--

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
INSERT INTO `permissions` VALUES (1,1,'view','View module data'),(2,1,'create','Create records'),(3,1,'update','Update records'),(4,1,'delete','Delete records'),(5,1,'approve','Approve transactions'),(6,1,'export','Export data'),(7,1,'manage','Manage module settings'),(8,2,'view','View module data'),(9,2,'create','Create records'),(10,2,'update','Update records'),(11,2,'delete','Delete records'),(12,2,'approve','Approve transactions'),(13,2,'export','Export data'),(14,2,'manage','Manage module settings'),(15,3,'view','View module data'),(16,3,'create','Create records'),(17,3,'update','Update records'),(18,3,'delete','Delete records'),(19,3,'approve','Approve transactions'),(20,3,'export','Export data'),(21,3,'manage','Manage module settings'),(22,4,'view','View module data'),(23,4,'create','Create records'),(24,4,'update','Update records'),(25,4,'delete','Delete records'),(26,4,'approve','Approve transactions'),(27,4,'export','Export data'),(28,4,'manage','Manage module settings'),(29,5,'view','View module data'),(30,5,'create','Create records'),(31,5,'update','Update records'),(32,5,'delete','Delete records'),(33,5,'approve','Approve transactions'),(34,5,'export','Export data'),(35,5,'manage','Manage module settings'),(36,6,'view','View module data'),(37,6,'create','Create records'),(38,6,'update','Update records'),(39,6,'delete','Delete records'),(40,6,'approve','Approve transactions'),(41,6,'export','Export data'),(42,6,'manage','Manage module settings'),(43,7,'view','View module data'),(44,7,'create','Create records'),(45,7,'update','Update records'),(46,7,'delete','Delete records'),(47,7,'approve','Approve transactions'),(48,7,'export','Export data'),(49,7,'manage','Manage module settings'),(50,8,'view','View module data'),(51,8,'create','Create records'),(52,8,'update','Update records'),(53,8,'delete','Delete records'),(54,8,'approve','Approve transactions'),(55,8,'export','Export data'),(56,8,'manage','Manage module settings'),(57,9,'view','View module data'),(58,9,'create','Create records'),(59,9,'update','Update records'),(60,9,'delete','Delete records'),(61,9,'approve','Approve transactions'),(62,9,'export','Export data'),(63,9,'manage','Manage module settings'),(64,10,'view','View module data'),(65,10,'create','Create records'),(66,10,'update','Update records'),(67,10,'delete','Delete records'),(68,10,'approve','Approve transactions'),(69,10,'export','Export data'),(70,10,'manage','Manage module settings'),(71,11,'view','View module data'),(72,11,'create','Create records'),(73,11,'update','Update records'),(74,11,'delete','Delete records'),(75,11,'approve','Approve transactions'),(76,11,'export','Export data'),(77,11,'manage','Manage module settings'),(78,12,'view','View module data'),(79,12,'create','Create records'),(80,12,'update','Update records'),(81,12,'delete','Delete records'),(82,12,'approve','Approve transactions'),(83,12,'export','Export data'),(84,12,'manage','Manage module settings'),(85,13,'view','View module data'),(86,13,'create','Create records'),(87,13,'update','Update records'),(88,13,'delete','Delete records'),(89,13,'approve','Approve transactions'),(90,13,'export','Export data'),(91,13,'manage','Manage module settings'),(94,16,'view','View chart of accounts'),(95,16,'create','Create accounts'),(96,16,'update','Update accounts'),(97,16,'delete','Delete accounts'),(101,17,'view','View accounting reports'),(102,17,'export','Export accounting reports'),(104,18,'view','View purchase records'),(105,18,'create','Create purchase records'),(106,18,'update','Update purchase records'),(107,18,'delete','Delete purchase records'),(111,19,'view','View product pricing and pricing history'),(112,19,'update','Update product prices'),(113,19,'create','Create product pricing'),(114,19,'delete','Delete product pricing');
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_price_history`
--

DROP TABLE IF EXISTS `product_price_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_price_history` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `product_id` bigint NOT NULL,
  `entity_type` varchar(20) NOT NULL DEFAULT 'PRODUCT',
  `entity_id` bigint DEFAULT NULL,
  `price_type` varchar(30) NOT NULL,
  `old_price` decimal(14,2) DEFAULT NULL,
  `new_price` decimal(14,2) DEFAULT NULL,
  `currency` varchar(3) NOT NULL DEFAULT 'USD',
  `changed_by` bigint DEFAULT NULL,
  `change_reason` text,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `fk_price_history_user` (`changed_by`),
  KEY `idx_price_history_product` (`product_id`,`created_at`),
  KEY `idx_price_history_entity` (`entity_type`,`entity_id`),
  CONSTRAINT `fk_price_history_product` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_price_history_user` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_price_history_entity` CHECK ((`entity_type` in (_cp850'PRODUCT',_cp850'VENDOR',_cp850'CUSTOMER'))),
  CONSTRAINT `chk_price_history_new` CHECK (((`new_price` is null) or (`new_price` >= 0))),
  CONSTRAINT `chk_price_history_old` CHECK (((`old_price` is null) or (`old_price` >= 0))),
  CONSTRAINT `chk_price_history_type` CHECK ((`price_type` in (_cp850'COST',_cp850'PURCHASE',_cp850'WHOLESALE',_cp850'DISTRIBUTOR',_cp850'CUSTOM',_cp850'RETAIL',_cp850'SALE')))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_price_history`
--

LOCK TABLES `product_price_history` WRITE;
/*!40000 ALTER TABLE `product_price_history` DISABLE KEYS */;
INSERT INTO `product_price_history` VALUES (1,175,'PRODUCT',NULL,'COST',NULL,25.00,'USD',10,'Product pricing updated.','2026-12-24 10:56:29.926'),(2,175,'PRODUCT',NULL,'RETAIL',23.00,82.00,'USD',10,'Product pricing updated.','2026-12-24 10:56:29.928'),(3,175,'PRODUCT',NULL,'SALE',NULL,50.00,'USD',10,'Product pricing updated.','2026-12-24 10:56:29.930'),(4,175,'VENDOR',4,'PURCHASE',NULL,14.00,'GBP',2,'Vendor purchase price updated from invoice PUR-1798093403297','2026-12-24 11:24:37.158'),(5,175,'VENDOR',2,'PURCHASE',NULL,78.00,'USD',2,'Vendor purchase price updated from invoice PUR-1798103208591','2026-12-24 14:08:23.322');
/*!40000 ALTER TABLE `product_price_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_prices`
--

DROP TABLE IF EXISTS `product_prices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_prices` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `product_id` bigint NOT NULL,
  `cost_price` decimal(14,2) DEFAULT NULL,
  `retail_price` decimal(14,2) NOT NULL DEFAULT '0.00',
  `sale_price` decimal(14,2) DEFAULT NULL,
  `currency` varchar(3) NOT NULL DEFAULT 'USD',
  `sale_start_date` datetime(3) DEFAULT NULL,
  `sale_end_date` datetime(3) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_product_prices_product` (`product_id`),
  CONSTRAINT `fk_product_prices_product` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_product_cost` CHECK (((`cost_price` is null) or (`cost_price` >= 0))),
  CONSTRAINT `chk_product_retail` CHECK ((`retail_price` >= 0)),
  CONSTRAINT `chk_product_sale` CHECK (((`sale_price` is null) or ((`sale_price` >= 0) and (`sale_price` <= `retail_price`)))),
  CONSTRAINT `chk_product_sale_dates` CHECK (((`sale_end_date` is null) or (`sale_start_date` is null) or (`sale_end_date` >= `sale_start_date`)))
) ENGINE=InnoDB AUTO_INCREMENT=256 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_prices`
--

LOCK TABLES `product_prices` WRITE;
/*!40000 ALTER TABLE `product_prices` DISABLE KEYS */;
INSERT INTO `product_prices` VALUES (1,1,NULL,64.31,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(2,2,NULL,129.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(3,3,NULL,89.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(4,4,NULL,89.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(5,5,NULL,79.57,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(6,6,NULL,75.42,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(7,7,NULL,77.05,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(8,8,NULL,87.52,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(9,9,NULL,87.33,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(10,10,NULL,80.29,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(11,11,NULL,120.31,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(12,12,NULL,92.37,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(13,13,NULL,109.10,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(14,14,NULL,107.57,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(15,15,NULL,101.95,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(16,16,NULL,117.44,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(17,17,NULL,127.29,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(18,18,NULL,129.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(19,19,NULL,139.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(20,20,NULL,129.04,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(21,21,NULL,124.30,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(22,22,NULL,197.59,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(23,23,NULL,192.86,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(24,24,NULL,185.51,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(25,25,NULL,68.47,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(26,26,NULL,65.37,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(27,27,NULL,65.80,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(28,28,NULL,68.53,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(29,29,NULL,72.44,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(30,30,NULL,75.86,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(31,31,NULL,73.61,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(32,32,NULL,79.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(33,33,NULL,79.35,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(34,34,NULL,80.42,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(35,35,NULL,80.92,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(36,36,NULL,99.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(37,37,NULL,101.39,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(38,38,NULL,128.71,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(39,39,NULL,99.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(40,40,NULL,87.35,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(41,41,NULL,102.60,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(42,42,NULL,120.35,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(43,43,NULL,88.02,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(44,44,NULL,101.39,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(45,45,NULL,107.90,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(46,46,NULL,89.14,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(47,47,NULL,92.39,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(48,48,NULL,62.66,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(49,49,NULL,89.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(50,50,NULL,109.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(51,51,NULL,74.20,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(52,52,NULL,109.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(53,53,NULL,109.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(54,54,NULL,165.46,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(55,55,NULL,80.82,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(56,56,NULL,129.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(57,57,NULL,133.47,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(58,58,NULL,209.17,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(59,59,NULL,81.11,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(60,60,NULL,117.83,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(61,61,NULL,116.84,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(62,62,NULL,130.92,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(63,63,NULL,220.35,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(64,64,NULL,255.27,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(65,65,NULL,156.28,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(66,66,NULL,147.74,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(67,67,NULL,146.65,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(68,68,NULL,136.34,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(69,69,NULL,122.23,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(70,70,NULL,113.21,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(71,71,NULL,99.61,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(72,72,NULL,129.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(73,73,NULL,109.88,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(74,74,NULL,116.44,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(75,75,NULL,110.82,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(76,76,NULL,126.95,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(77,77,NULL,77.33,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(78,78,NULL,86.61,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(79,79,NULL,82.78,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(80,80,NULL,94.28,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(81,81,NULL,93.34,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(82,82,NULL,129.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(83,83,NULL,149.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(84,84,NULL,129.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(85,85,NULL,139.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(86,86,NULL,171.77,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(87,87,NULL,137.73,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(88,88,NULL,71.01,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(89,89,NULL,129.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(90,90,NULL,142.96,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(91,91,NULL,76.54,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(92,92,NULL,77.06,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(93,93,NULL,155.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(94,94,NULL,123.40,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(95,95,NULL,122.11,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(96,96,NULL,114.39,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(97,97,NULL,125.41,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(98,98,NULL,217.38,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(99,99,NULL,116.62,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(100,100,NULL,237.23,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(101,101,NULL,99.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(102,102,NULL,150.92,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(103,103,NULL,79.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(104,104,NULL,112.60,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(105,105,NULL,111.17,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(106,106,NULL,139.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(107,107,NULL,59.40,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(108,108,NULL,89.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(109,109,NULL,109.33,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(110,110,NULL,123.66,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(111,111,NULL,114.34,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(112,112,NULL,171.78,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(113,113,NULL,85.62,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(114,114,NULL,68.36,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(115,115,NULL,66.95,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(116,116,NULL,85.45,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(117,117,NULL,69.57,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(118,118,NULL,60.49,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(119,119,NULL,120.32,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(120,120,NULL,129.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(121,121,NULL,132.95,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(122,122,NULL,94.48,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(123,123,NULL,93.22,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(124,124,NULL,84.87,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(125,125,NULL,149.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(126,126,NULL,97.02,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(127,127,NULL,97.17,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(128,128,NULL,93.59,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(129,129,NULL,89.58,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(130,130,NULL,90.71,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(131,131,NULL,98.45,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(132,132,NULL,93.30,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(133,133,NULL,100.28,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(134,134,NULL,96.50,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(135,135,NULL,117.00,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(136,136,NULL,97.81,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(137,137,NULL,109.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(138,138,NULL,102.02,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(139,139,NULL,129.45,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(140,140,NULL,135.42,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(141,141,NULL,85.70,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(142,142,NULL,328.15,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(143,143,NULL,75.83,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(144,144,NULL,89.10,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(145,145,NULL,88.11,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(146,146,NULL,93.59,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(147,147,NULL,145.59,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(148,148,NULL,124.79,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(149,149,NULL,103.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(150,150,NULL,201.14,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(151,151,NULL,93.59,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(152,152,NULL,103.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(153,153,NULL,114.39,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(154,154,NULL,119.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(155,155,NULL,103.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(156,156,NULL,114.39,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(157,157,NULL,343.69,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(158,158,NULL,93.59,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(159,159,NULL,149.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(160,160,NULL,93.59,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(161,161,NULL,103.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(162,162,NULL,166.39,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(163,163,NULL,124.79,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(164,164,NULL,124.79,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(165,165,NULL,135.19,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(166,166,NULL,166.39,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(167,167,NULL,99.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(168,168,NULL,99.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(169,169,NULL,109.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(170,170,NULL,149.99,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(171,171,NULL,47.00,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(172,172,NULL,52.00,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(173,173,NULL,25.00,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(174,174,NULL,23.00,NULL,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:45:51.876'),(175,175,25.00,82.00,50.00,'USD',NULL,NULL,1,'2026-12-24 10:45:51.876','2026-12-24 10:56:29.911');
/*!40000 ALTER TABLE `product_prices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permissions`
--

DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permissions` (
  `role_id` bigint NOT NULL,
  `permission_id` bigint NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`role_id`,`permission_id`),
  KEY `role_permissions_permission_id_fkey` (`permission_id`),
  CONSTRAINT `role_permissions_permission_id_fkey` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `role_permissions_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permissions`
--

LOCK TABLES `role_permissions` WRITE;
/*!40000 ALTER TABLE `role_permissions` DISABLE KEYS */;
INSERT INTO `role_permissions` VALUES (1,1,'2026-12-10 07:35:57.596'),(1,2,'2026-12-10 07:35:57.596'),(1,3,'2026-12-10 07:35:57.596'),(1,4,'2026-12-10 07:35:57.596'),(1,5,'2026-12-10 07:35:57.596'),(1,6,'2026-12-10 07:35:57.596'),(1,7,'2026-12-10 07:35:57.596'),(1,8,'2026-12-10 07:35:57.596'),(1,9,'2026-12-10 07:35:57.596'),(1,10,'2026-12-10 07:35:57.596'),(1,11,'2026-12-10 07:35:57.596'),(1,12,'2026-12-10 07:35:57.596'),(1,13,'2026-12-10 07:35:57.596'),(1,14,'2026-12-10 07:35:57.596'),(1,15,'2026-12-10 07:35:57.596'),(1,16,'2026-12-10 07:35:57.596'),(1,17,'2026-12-10 07:35:57.596'),(1,18,'2026-12-10 07:35:57.596'),(1,19,'2026-12-10 07:35:57.596'),(1,20,'2026-12-10 07:35:57.596'),(1,21,'2026-12-10 07:35:57.596'),(1,22,'2026-12-10 07:35:57.596'),(1,23,'2026-12-10 07:35:57.596'),(1,24,'2026-12-10 07:35:57.596'),(1,25,'2026-12-10 07:35:57.596'),(1,26,'2026-12-10 07:35:57.596'),(1,27,'2026-12-10 07:35:57.596'),(1,28,'2026-12-10 07:35:57.596'),(1,29,'2026-12-10 07:35:57.596'),(1,30,'2026-12-10 07:35:57.596'),(1,31,'2026-12-10 07:35:57.596'),(1,32,'2026-12-10 07:35:57.596'),(1,33,'2026-12-10 07:35:57.596'),(1,34,'2026-12-10 07:35:57.596'),(1,35,'2026-12-10 07:35:57.596'),(1,36,'2026-12-10 07:35:57.596'),(1,37,'2026-12-10 07:35:57.596'),(1,38,'2026-12-10 07:35:57.596'),(1,39,'2026-12-10 07:35:57.596'),(1,40,'2026-12-10 07:35:57.596'),(1,41,'2026-12-10 07:35:57.596'),(1,42,'2026-12-10 07:35:57.596'),(1,43,'2026-12-10 07:35:57.596'),(1,44,'2026-12-10 07:35:57.596'),(1,45,'2026-12-10 07:35:57.596'),(1,46,'2026-12-10 07:35:57.596'),(1,47,'2026-12-10 07:35:57.596'),(1,48,'2026-12-10 07:35:57.596'),(1,49,'2026-12-10 07:35:57.596'),(1,50,'2026-12-10 07:35:57.596'),(1,51,'2026-12-10 07:35:57.596'),(1,52,'2026-12-10 07:35:57.596'),(1,53,'2026-12-10 07:35:57.596'),(1,54,'2026-12-10 07:35:57.596'),(1,55,'2026-12-10 07:35:57.596'),(1,56,'2026-12-10 07:35:57.596'),(1,57,'2026-12-10 07:35:57.596'),(1,58,'2026-12-10 07:35:57.596'),(1,59,'2026-12-10 07:35:57.596'),(1,60,'2026-12-10 07:35:57.596'),(1,61,'2026-12-10 07:35:57.596'),(1,62,'2026-12-10 07:35:57.596'),(1,63,'2026-12-10 07:35:57.596'),(1,64,'2026-12-10 07:35:57.596'),(1,65,'2026-12-10 07:35:57.596'),(1,66,'2026-12-10 07:35:57.596'),(1,67,'2026-12-10 07:35:57.596'),(1,68,'2026-12-10 07:35:57.596'),(1,69,'2026-12-10 07:35:57.596'),(1,70,'2026-12-10 07:35:57.596'),(1,71,'2026-12-10 07:35:57.596'),(1,72,'2026-12-10 07:35:57.596'),(1,73,'2026-12-10 07:35:57.596'),(1,74,'2026-12-10 07:35:57.596'),(1,75,'2026-12-10 07:35:57.596'),(1,76,'2026-12-10 07:35:57.596'),(1,77,'2026-12-10 07:35:57.596'),(1,78,'2026-12-10 07:35:57.596'),(1,79,'2026-12-10 07:35:57.596'),(1,80,'2026-12-10 07:35:57.596'),(1,81,'2026-12-10 07:35:57.596'),(1,82,'2026-12-10 07:35:57.596'),(1,83,'2026-12-10 07:35:57.596'),(1,84,'2026-12-10 07:35:57.596'),(1,85,'2026-12-10 07:35:57.596'),(1,86,'2026-12-10 07:35:57.596'),(1,87,'2026-12-10 07:35:57.596'),(1,88,'2026-12-10 07:35:57.596'),(1,89,'2026-12-10 07:35:57.596'),(1,90,'2026-12-10 07:35:57.596'),(1,91,'2026-12-10 07:35:57.596'),(1,94,'2026-12-23 12:09:20.702'),(1,95,'2026-12-23 12:09:20.702'),(1,96,'2026-12-23 12:09:20.702'),(1,97,'2026-12-23 12:09:20.702'),(1,101,'2026-12-23 12:09:20.702'),(1,102,'2026-12-23 12:09:20.702'),(2,1,'2026-12-18 13:01:23.507'),(2,2,'2026-12-18 13:01:23.507'),(2,3,'2026-12-18 13:01:23.507'),(2,4,'2026-12-18 13:01:23.507'),(2,5,'2026-12-18 13:01:23.507'),(2,6,'2026-12-18 13:01:23.507'),(2,7,'2026-12-18 13:01:23.507'),(2,8,'2026-12-18 13:01:23.507'),(2,9,'2026-12-18 13:01:23.507'),(2,10,'2026-12-18 13:01:23.507'),(2,11,'2026-12-18 13:01:23.507'),(2,12,'2026-12-18 13:01:23.507'),(2,13,'2026-12-18 13:01:23.507'),(2,14,'2026-12-18 13:01:23.507'),(2,15,'2026-12-18 13:01:23.507'),(2,16,'2026-12-18 13:01:23.507'),(2,17,'2026-12-18 13:01:23.507'),(2,18,'2026-12-18 13:01:23.507'),(2,19,'2026-12-18 13:01:23.507'),(2,20,'2026-12-18 13:01:23.507'),(2,21,'2026-12-18 13:01:23.507'),(2,22,'2026-12-18 13:01:23.507'),(2,23,'2026-12-18 13:01:23.507'),(2,24,'2026-12-18 13:01:23.507'),(2,25,'2026-12-18 13:01:23.507'),(2,26,'2026-12-18 13:01:23.507'),(2,27,'2026-12-18 13:01:23.507'),(2,28,'2026-12-18 13:01:23.507'),(2,29,'2026-12-18 13:01:23.507'),(2,30,'2026-12-18 13:01:23.507'),(2,31,'2026-12-18 13:01:23.507'),(2,32,'2026-12-18 13:01:23.507'),(2,33,'2026-12-18 13:01:23.507'),(2,34,'2026-12-18 13:01:23.507'),(2,35,'2026-12-18 13:01:23.507'),(2,36,'2026-12-18 13:01:23.507'),(2,37,'2026-12-18 13:01:23.507'),(2,38,'2026-12-18 13:01:23.507'),(2,39,'2026-12-18 13:01:23.507'),(2,40,'2026-12-18 13:01:23.507'),(2,41,'2026-12-18 13:01:23.507'),(2,42,'2026-12-18 13:01:23.507'),(2,43,'2026-12-18 13:01:23.507'),(2,44,'2026-12-18 13:01:23.507'),(2,45,'2026-12-18 13:01:23.507'),(2,46,'2026-12-18 13:01:23.507'),(2,47,'2026-12-18 13:01:23.507'),(2,48,'2026-12-18 13:01:23.507'),(2,49,'2026-12-18 13:01:23.507'),(2,50,'2026-12-18 13:01:23.507'),(2,51,'2026-12-18 13:01:23.507'),(2,52,'2026-12-18 13:01:23.507'),(2,53,'2026-12-18 13:01:23.507'),(2,54,'2026-12-18 13:01:23.507'),(2,55,'2026-12-18 13:01:23.507'),(2,56,'2026-12-18 13:01:23.507'),(2,57,'2026-12-18 13:01:23.507'),(2,58,'2026-12-18 13:01:23.507'),(2,59,'2026-12-18 13:01:23.507'),(2,60,'2026-12-18 13:01:23.507'),(2,61,'2026-12-18 13:01:23.507'),(2,62,'2026-12-18 13:01:23.507'),(2,63,'2026-12-18 13:01:23.507'),(2,71,'2026-12-18 13:01:23.507'),(2,72,'2026-12-18 13:01:23.507'),(2,73,'2026-12-18 13:01:23.507'),(2,74,'2026-12-18 13:01:23.507'),(2,75,'2026-12-18 13:01:23.507'),(2,76,'2026-12-18 13:01:23.507'),(2,77,'2026-12-18 13:01:23.507'),(2,78,'2026-12-18 13:01:23.507'),(2,79,'2026-12-18 13:01:23.507'),(2,80,'2026-12-18 13:01:23.507'),(2,81,'2026-12-18 13:01:23.507'),(2,82,'2026-12-18 13:01:23.507'),(2,83,'2026-12-18 13:01:23.507'),(2,84,'2026-12-18 13:01:23.507'),(2,85,'2026-12-18 13:01:23.507'),(2,86,'2026-12-18 13:01:23.507'),(2,87,'2026-12-18 13:01:23.507'),(2,88,'2026-12-18 13:01:23.507'),(2,89,'2026-12-18 13:01:23.507'),(2,90,'2026-12-18 13:01:23.507'),(2,91,'2026-12-18 13:01:23.507'),(2,94,'2026-12-23 12:09:20.702'),(2,95,'2026-12-23 12:09:20.702'),(2,96,'2026-12-23 12:09:20.702'),(2,97,'2026-12-23 12:09:20.702'),(2,101,'2026-12-23 12:09:20.702'),(2,102,'2026-12-23 12:09:20.702'),(3,1,'2026-12-18 14:51:31.763'),(3,2,'2026-12-18 14:51:31.763'),(3,3,'2026-12-18 14:51:31.763'),(3,4,'2026-12-18 14:51:31.763'),(3,5,'2026-12-18 14:51:31.763'),(3,6,'2026-12-18 14:51:31.763'),(3,7,'2026-12-18 14:51:31.763'),(3,8,'2026-12-18 14:51:31.763'),(3,9,'2026-12-18 14:51:31.763'),(3,10,'2026-12-18 14:51:31.763'),(3,11,'2026-12-18 14:51:31.763'),(3,12,'2026-12-18 14:51:31.763'),(3,13,'2026-12-18 14:51:31.763'),(3,14,'2026-12-18 14:51:31.763'),(3,15,'2026-12-18 14:51:31.763'),(3,16,'2026-12-18 14:51:31.763'),(3,17,'2026-12-18 14:51:31.763'),(3,18,'2026-12-18 14:51:31.763'),(3,19,'2026-12-18 14:51:31.763'),(3,20,'2026-12-18 14:51:31.763'),(3,21,'2026-12-18 14:51:31.763'),(3,22,'2026-12-18 14:51:31.763'),(3,23,'2026-12-18 14:51:31.763'),(3,24,'2026-12-18 14:51:31.763'),(3,25,'2026-12-18 14:51:31.763'),(3,26,'2026-12-18 14:51:31.763'),(3,27,'2026-12-18 14:51:31.763'),(3,28,'2026-12-18 14:51:31.763'),(3,29,'2026-12-18 14:51:31.763'),(3,30,'2026-12-18 14:51:31.763'),(3,31,'2026-12-18 14:51:31.763'),(3,32,'2026-12-18 14:51:31.763'),(3,33,'2026-12-18 14:51:31.763'),(3,34,'2026-12-18 14:51:31.763'),(3,35,'2026-12-18 14:51:31.763'),(3,36,'2026-12-18 14:51:31.763'),(3,37,'2026-12-18 14:51:31.763'),(3,38,'2026-12-18 14:51:31.763'),(3,39,'2026-12-18 14:51:31.763'),(3,40,'2026-12-18 14:51:31.763'),(3,41,'2026-12-18 14:51:31.763'),(3,42,'2026-12-18 14:51:31.763'),(3,43,'2026-12-18 14:51:31.763'),(3,44,'2026-12-18 14:51:31.763'),(3,45,'2026-12-18 14:51:31.763'),(3,46,'2026-12-18 14:51:31.763'),(3,47,'2026-12-18 14:51:31.763'),(3,48,'2026-12-18 14:51:31.763'),(3,49,'2026-12-18 14:51:31.763'),(3,50,'2026-12-18 14:51:31.763'),(3,51,'2026-12-18 14:51:31.763'),(3,52,'2026-12-18 14:51:31.763'),(3,53,'2026-12-18 14:51:31.763'),(3,54,'2026-12-18 14:51:31.763'),(3,55,'2026-12-18 14:51:31.763'),(3,56,'2026-12-18 14:51:31.763'),(3,57,'2026-12-18 14:51:31.763'),(3,58,'2026-12-18 14:51:31.763'),(3,59,'2026-12-18 14:51:31.763'),(3,60,'2026-12-18 14:51:31.763'),(3,61,'2026-12-18 14:51:31.763'),(3,62,'2026-12-18 14:51:31.763'),(3,63,'2026-12-18 14:51:31.763'),(3,64,'2026-12-18 14:51:31.763'),(3,65,'2026-12-18 14:51:31.763'),(3,66,'2026-12-18 14:51:31.763'),(3,67,'2026-12-18 14:51:31.763'),(3,68,'2026-12-18 14:51:31.763'),(3,69,'2026-12-18 14:51:31.763'),(3,70,'2026-12-18 14:51:31.763'),(3,71,'2026-12-18 14:51:31.763'),(3,72,'2026-12-18 14:51:31.763'),(3,73,'2026-12-18 14:51:31.763'),(3,74,'2026-12-18 14:51:31.763'),(3,75,'2026-12-18 14:51:31.763'),(3,76,'2026-12-18 14:51:31.763'),(3,77,'2026-12-18 14:51:31.763'),(4,1,'2026-12-10 14:45:07.537'),(4,2,'2026-12-10 14:45:07.537'),(4,3,'2026-12-10 14:45:07.537'),(4,4,'2026-12-10 14:45:07.537'),(4,5,'2026-12-10 14:45:07.537'),(4,6,'2026-12-10 14:45:07.537'),(4,7,'2026-12-10 14:45:07.537'),(4,15,'2026-12-10 14:45:07.537'),(4,36,'2026-12-23 12:58:34.452'),(4,43,'2026-12-23 12:58:34.452'),(6,1,'2026-12-18 14:51:06.082'),(6,2,'2026-12-18 14:51:06.082'),(6,3,'2026-12-18 14:51:06.082'),(6,4,'2026-12-18 14:51:06.082'),(6,5,'2026-12-18 14:51:06.082'),(6,6,'2026-12-18 14:51:06.082'),(6,7,'2026-12-18 14:51:06.082'),(6,8,'2026-12-18 14:51:06.082'),(6,9,'2026-12-18 14:51:06.082'),(6,10,'2026-12-18 14:51:06.082'),(6,11,'2026-12-18 14:51:06.082'),(6,12,'2026-12-18 14:51:06.082'),(6,13,'2026-12-18 14:51:06.082'),(6,14,'2026-12-18 14:51:06.082'),(6,15,'2026-12-18 14:51:06.082'),(6,16,'2026-12-18 14:51:06.082'),(6,17,'2026-12-18 14:51:06.082'),(6,18,'2026-12-18 14:51:06.082'),(6,19,'2026-12-18 14:51:06.082'),(6,20,'2026-12-18 14:51:06.082'),(6,21,'2026-12-18 14:51:06.082'),(6,29,'2026-12-18 14:51:06.082'),(6,30,'2026-12-18 14:51:06.082'),(6,31,'2026-12-18 14:51:06.082'),(6,32,'2026-12-18 14:51:06.082'),(6,33,'2026-12-18 14:51:06.082'),(6,34,'2026-12-18 14:51:06.082'),(6,35,'2026-12-18 14:51:06.082'),(6,36,'2026-12-23 12:58:34.452'),(6,43,'2026-12-23 12:58:34.452'),(6,50,'2026-12-18 14:51:06.082'),(6,51,'2026-12-18 14:51:06.082'),(6,52,'2026-12-18 14:51:06.082'),(6,53,'2026-12-18 14:51:06.082'),(6,54,'2026-12-18 14:51:06.082'),(6,55,'2026-12-18 14:51:06.082'),(6,56,'2026-12-18 14:51:06.082'),(6,78,'2026-12-18 14:51:06.082'),(6,79,'2026-12-18 14:51:06.082'),(6,80,'2026-12-18 14:51:06.082'),(6,81,'2026-12-18 14:51:06.082'),(6,82,'2026-12-18 14:51:06.082'),(6,83,'2026-12-18 14:51:06.082'),(6,84,'2026-12-18 14:51:06.082'),(6,85,'2026-12-18 14:51:06.082'),(6,86,'2026-12-18 14:51:06.082'),(6,87,'2026-12-18 14:51:06.082'),(6,88,'2026-12-18 14:51:06.082'),(6,89,'2026-12-18 14:51:06.082'),(6,90,'2026-12-18 14:51:06.082'),(6,91,'2026-12-18 14:51:06.082'),(7,1,'2026-12-26 10:44:56.001'),(7,2,'2026-12-26 10:44:56.001'),(7,3,'2026-12-26 10:44:56.001'),(7,4,'2026-12-26 10:44:56.001'),(7,5,'2026-12-26 10:44:56.001'),(7,6,'2026-12-26 10:44:56.001'),(7,7,'2026-12-26 10:44:56.001'),(7,9,'2026-12-26 10:44:56.001'),(7,10,'2026-12-26 10:44:56.001'),(7,11,'2026-12-26 10:44:56.001'),(7,12,'2026-12-26 10:44:56.001'),(7,13,'2026-12-26 10:44:56.001'),(7,14,'2026-12-26 10:44:56.001'),(7,15,'2026-12-26 10:44:56.001'),(7,19,'2026-12-26 10:44:56.001'),(7,20,'2026-12-26 10:44:56.001'),(7,21,'2026-12-26 10:44:56.001'),(7,29,'2026-12-26 10:44:56.001'),(7,30,'2026-12-26 10:44:56.001'),(7,31,'2026-12-26 10:44:56.001'),(7,32,'2026-12-26 10:44:56.001'),(7,33,'2026-12-26 10:44:56.001'),(7,34,'2026-12-26 10:44:56.001'),(7,35,'2026-12-26 10:44:56.001'),(7,36,'2026-12-26 10:44:56.001'),(7,44,'2026-12-26 10:44:56.001'),(7,45,'2026-12-26 10:44:56.001'),(7,46,'2026-12-26 10:44:56.001'),(7,50,'2026-12-26 10:44:56.001'),(7,51,'2026-12-26 10:44:56.001'),(7,52,'2026-12-26 10:44:56.001'),(7,53,'2026-12-26 10:44:56.001'),(7,54,'2026-12-26 10:44:56.001'),(7,55,'2026-12-26 10:44:56.001'),(7,56,'2026-12-26 10:44:56.001'),(7,78,'2026-12-26 10:44:56.001'),(7,79,'2026-12-26 10:44:56.001'),(7,80,'2026-12-26 10:44:56.001'),(7,81,'2026-12-26 10:44:56.001'),(7,82,'2026-12-26 10:44:56.001'),(7,83,'2026-12-26 10:44:56.001'),(7,84,'2026-12-26 10:44:56.001'),(7,85,'2026-12-26 10:44:56.001'),(7,86,'2026-12-26 10:44:56.001'),(7,87,'2026-12-26 10:44:56.001'),(7,88,'2026-12-26 10:44:56.001'),(7,89,'2026-12-26 10:44:56.001'),(7,90,'2026-12-26 10:44:56.001'),(7,91,'2026-12-26 10:44:56.001'),(7,94,'2026-12-26 10:44:56.001'),(7,95,'2026-12-26 10:44:56.001'),(7,96,'2026-12-26 10:44:56.001'),(7,97,'2026-12-26 10:44:56.001'),(7,101,'2026-12-26 10:44:56.001'),(7,104,'2026-12-26 10:44:56.001'),(7,105,'2026-12-26 10:44:56.001'),(7,106,'2026-12-26 10:44:56.001'),(7,107,'2026-12-26 10:44:56.001'),(7,111,'2026-12-26 10:44:56.001'),(7,112,'2026-12-26 10:44:56.001'),(7,113,'2026-12-26 10:44:56.001'),(7,114,'2026-12-26 10:44:56.001');
/*!40000 ALTER TABLE `role_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `description` text,
  `is_system` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `roles_name_key` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'ADMIN','Full system administrator access',1,'2026-12-10 07:35:57.596'),(2,'MANAGER','Manager with assigned operational permissions',1,'2026-12-10 07:35:57.596'),(3,'EMPLOYEE','Employee with restricted access',1,'2026-12-10 07:35:57.596'),(4,'ACCOUNTANT','accountants manage',0,'2026-12-10 14:43:18.722'),(6,'MY','mu',0,'2026-12-18 14:46:03.486'),(7,'PURCHASE','ghj',0,'2026-12-22 20:32:17.600');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_return_items`
--

DROP TABLE IF EXISTS `sales_return_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_return_items` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `return_id` bigint NOT NULL,
  `sale_item_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  `warehouse_id` bigint NOT NULL,
  `bin_id` bigint NOT NULL,
  `quantity` decimal(14,3) NOT NULL,
  `unit_price` decimal(14,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `line_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sales_return_item` (`return_id`,`sale_item_id`),
  KEY `idx_sales_return_items_sale_item` (`sale_item_id`),
  KEY `idx_sales_return_items_product` (`product_id`),
  KEY `idx_sales_return_items_warehouse` (`warehouse_id`),
  KEY `idx_sales_return_items_bin` (`bin_id`),
  CONSTRAINT `chk_sales_return_quantity` CHECK ((`quantity` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_return_items`
--

LOCK TABLES `sales_return_items` WRITE;
/*!40000 ALTER TABLE `sales_return_items` DISABLE KEYS */;
INSERT INTO `sales_return_items` VALUES (1,1,8,175,1,2,1.000,25.00,0.00,25.00,'2026-12-21 11:00:15.135'),(2,2,9,175,1,2,1.000,23.00,0.00,23.00,'2026-12-22 11:38:31.732'),(3,3,12,175,1,2,1.000,53.00,0.00,106.00,'2026-12-24 14:55:53.143');
/*!40000 ALTER TABLE `sales_return_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_returns`
--

DROP TABLE IF EXISTS `sales_returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_returns` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `return_number` varchar(60) NOT NULL,
  `request_key` char(36) NOT NULL,
  `sale_id` bigint NOT NULL,
  `customer_id` bigint DEFAULT NULL,
  `return_date` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `reason` varchar(2000) NOT NULL,
  `notes` text,
  `refund_method` varchar(30) NOT NULL DEFAULT 'NONE',
  `refund_total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `status` varchar(20) NOT NULL DEFAULT 'COMPLETED',
  `created_by` bigint NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sales_returns_number` (`return_number`),
  UNIQUE KEY `uq_sales_returns_request` (`request_key`),
  KEY `idx_sales_returns_sale` (`sale_id`),
  KEY `idx_sales_returns_customer` (`customer_id`),
  KEY `idx_sales_returns_date` (`return_date`),
  KEY `idx_sales_returns_status` (`status`),
  KEY `idx_sales_returns_created_by` (`created_by`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_returns`
--

LOCK TABLES `sales_returns` WRITE;
/*!40000 ALTER TABLE `sales_returns` DISABLE KEYS */;
INSERT INTO `sales_returns` VALUES (1,'SR-1797832815102-A1FC5D70','d01213e5-3c57-4523-ac3f-c103413f2638',8,NULL,'2026-12-21 11:00:15.111','rtt',NULL,'CASH',25.00,'COMPLETED',2,'2026-12-21 11:00:15.111'),(2,'SR-1797921511708-B643700C','76c6b94e-02a9-4294-a8fc-6baec1f83ead',9,4,'2026-12-22 11:38:31.710','yes',NULL,'CASH',23.00,'COMPLETED',2,'2026-12-22 11:38:31.710'),(3,'SR-1798106153118-FFE68669','828ccab6-8c88-4f95-8a9f-e8726a3ff5fb',12,2,'2026-12-24 14:55:53.120','nnn',NULL,'NONE',106.00,'COMPLETED',2,'2026-12-24 14:55:53.120');
/*!40000 ALTER TABLE `sales_returns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_sessions`
--

DROP TABLE IF EXISTS `user_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_sessions` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `token_hash` varchar(255) NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  `revoked_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_sessions_token_hash_key` (`token_hash`),
  KEY `user_sessions_expires_at_idx` (`expires_at`),
  KEY `user_sessions_user_id_idx` (`user_id`),
  CONSTRAINT `user_sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=193 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_sessions`
--

LOCK TABLES `user_sessions` WRITE;
/*!40000 ALTER TABLE `user_sessions` DISABLE KEYS */;
INSERT INTO `user_sessions` VALUES (1,2,'10a2f2546626ab6607c0f2debc8873b02b228c8ace1cc70fce805a2bd2b6f9a4','2026-12-17 07:51:04.493',NULL,'2026-12-10 07:51:04.512'),(2,2,'1da62795b2cff00c9508a9830db9122bed7c571106f596a15fa37ee49b08ea96','2026-12-17 07:56:11.758','2026-12-10 07:58:29.360','2026-12-10 07:56:11.764'),(3,2,'8ecb59ddd9c218911c2523cf95d30a9327d5296363142190a7e8e8f8ffd65bbc','2026-12-17 07:58:45.211',NULL,'2026-12-10 07:58:45.217'),(4,2,'4d4e21e67016558eb975642c65b84a29af79e542debff329fc7c668187b01ac0','2026-12-17 10:55:01.536','2026-12-10 10:55:20.186','2026-12-10 10:55:01.556'),(5,2,'4029bbe18c620d215b86c5e9a1e504ba8fb0424a86fa904be32c6846c6f769b5','2026-12-17 11:02:54.662','2026-12-10 11:04:21.482','2026-12-10 11:02:54.672'),(6,2,'8ee6c924b06ee12a8e23687c2207ba74c6f80b3c7e2d923503aa5385b2d11fe5','2026-12-17 11:05:52.310',NULL,'2026-12-10 11:05:52.314'),(7,3,'158bfcfd2af347293e2a994a86d8c48598b31a6ec2a25c857047d913fa82fed3','2026-12-17 11:06:13.614',NULL,'2026-12-10 11:06:13.616'),(8,3,'e186d359b4ade8b9097229cd9c307c424d63e097819f53c6027d187cd8755ffe','2026-12-17 11:06:20.621','2026-12-10 11:06:27.848','2026-12-10 11:06:20.623'),(9,2,'01f8ef2eacf7badd370417bb59408197be5d6c935b41b395baa757826a693f07','2026-12-17 11:12:39.245',NULL,'2026-12-10 11:12:39.249'),(10,2,'d4e58140c02adbdc5a072b8167142323a225defcc7e6ba8236215ebac023c0d6','2026-12-17 11:12:48.149','2026-12-10 14:44:12.030','2026-12-10 11:12:48.152'),(11,2,'90a2248bc19a2e1982dbbea71c9850f5e70b0513f09f7b016ef6f1591d46c51f','2026-12-17 14:44:47.727','2026-12-10 14:45:13.663','2026-12-10 14:44:47.735'),(12,2,'6237476e7a79eb66ad430928a51c3746aafed0cdd9802cd625b37805f7868230','2026-12-17 14:45:42.039','2026-12-10 14:47:47.648','2026-12-10 14:45:42.042'),(13,2,'17d85f317da23c71b03eb49c7aef20a2dc3b82f1635d0c3b001977fb3cbaeccf','2026-12-17 14:49:00.376',NULL,'2026-12-10 14:49:00.379'),(14,4,'2ad366e416ef25e883822c1b19a841d82537ce717fae5322232ec70e0beda95d','2026-12-17 14:49:13.160','2026-12-10 14:50:43.178','2026-12-10 14:49:13.162'),(15,2,'03bab65b8e870a3f2abc68b9a5efec74ecd065f9b3dd3b4a242296785fd15c51','2026-12-17 14:50:55.441','2026-12-10 14:56:24.312','2026-12-10 14:50:55.444'),(16,2,'9d539592b7446b5918d60705061e3ffb364e168d7be47bda4f52473f9f74c063','2026-12-17 14:57:58.986',NULL,'2026-12-10 14:57:58.989'),(17,2,'c1bbc10e3f9d0e5694e3c8ba252c005915cef9311db661a65235045bd796ca1b','2026-12-17 14:58:05.767',NULL,'2026-12-10 14:58:05.770'),(18,5,'9939ed5ec462e6c8d6e7c9c43cd3abf37e9b7e5b5148214fe800c13eb3312b5a','2026-12-17 14:58:15.996','2026-12-10 14:59:56.142','2026-12-10 14:58:15.999'),(19,2,'6282daae11de12a25fce80dac6eea5da00011ab10a21329e0c859cedb2411110','2026-12-17 15:00:07.870','2026-12-10 15:00:34.645','2026-12-10 15:00:07.875'),(20,2,'6cc6a153b7e862dc764f8ebd8ef12fc685b0a757c81ae0d85567b03c0e2967ee','2026-12-18 05:30:31.635',NULL,'2026-12-11 05:30:31.654'),(21,2,'e39c5acfc3dd30e37ee9ec47bd091b69269b96667da008b34785167beb79f38f','2026-12-18 05:41:04.896','2026-12-11 10:31:44.669','2026-12-11 05:41:04.909'),(22,4,'beacee46d1684fab1f7e343481f02da9e77a46505f8b60ebbda55ff369b37b9c','2026-12-18 10:32:00.681','2026-12-11 10:32:24.269','2026-12-11 10:32:00.695'),(23,2,'70b9ae9eabd4f34bc05ab605afcdfc5dae35126c53eac586508ee4ccfea67ea2','2026-12-18 10:32:35.579','2026-12-11 10:33:03.804','2026-12-11 10:32:35.582'),(24,3,'ede9a7854c7f8e221fd4b86ded9022c6441f11ab4d9898464b37b0c55ad8d259','2026-12-18 10:33:16.767','2026-12-11 10:33:45.264','2026-12-11 10:33:16.771'),(25,2,'0787d98084f4bda2538a229e93b785b7decbc8b30f136a5134696301a4c52ddb','2026-12-18 10:33:56.066',NULL,'2026-12-11 10:33:56.069'),(26,3,'6f748f2a8681825083fe259007cd2767b69efbabf1de297f811c4f1887bc7e77','2026-12-18 10:52:06.405','2026-12-11 10:53:37.342','2026-12-11 10:52:06.408'),(27,2,'4915f767b8da2b6f56ca2461451ba64791e140817c6fce8b40175a7da18e7e4e','2026-12-18 10:53:50.735','2026-12-11 10:54:30.667','2026-12-11 10:53:50.738'),(28,3,'1789dd688a85b08404d3fce1f79585da624764695b0ef83b0e17913d4e282070','2026-12-18 10:54:44.306','2026-12-11 10:54:58.308','2026-12-11 10:54:44.311'),(29,2,'69e33d4316e396cf0aa2988a1445b384ea43f499e7bbf1b279f914213ae4d560','2026-12-18 10:55:18.018',NULL,'2026-12-11 10:55:18.022'),(30,2,'8cf426d00441007d7e4489e65c2c2531de9914b21cf52458748b8c5a6e08f731','2026-12-18 10:55:23.809',NULL,'2026-12-11 10:55:23.813'),(32,2,'2a48285bd86e2b956973f2ee43fcb3dc7764012e6d7cd669de8e634f0ed08728','2026-12-18 16:52:49.512','2026-12-12 10:13:48.000','2026-12-11 21:52:49.518'),(33,2,'1486a3f90c1a62d39b6eb4e3538f685c866def62931ac04f97863a468661c4aa','2026-12-19 05:15:29.728','2026-12-12 10:16:57.000','2026-12-12 10:15:29.746'),(34,3,'58587706db1e643d44c70282efc013255cef6b94177bd93c8a3273f49632cb5f','2026-12-19 05:17:09.430','2026-12-12 10:18:01.000','2026-12-12 10:17:09.436'),(35,2,'103b5abbd10c84a43339b49aa9cdd4e3b576c79aa3ea47cd270254237c548411','2026-12-19 05:18:19.802',NULL,'2026-12-12 10:18:19.808'),(36,2,'4595a23c9dc902775f8c08a88dc37c5990efb825ac3032b23e13ed19ee6006fa','2026-12-19 05:33:18.317','2026-12-12 11:02:45.000','2026-12-12 10:33:18.323'),(37,2,'bd0d582e1a13d0db4b1c33093159eb919880d920cd5df5a3f4b4f4aafc4d5720','2026-12-19 06:03:30.699','2026-12-12 11:06:38.000','2026-12-12 11:03:30.705'),(38,2,'30e08717c0d3eb4970bb28465d26a276b4944a537cfa2b24d5d3c1aba25779e1','2026-12-19 06:07:33.271','2026-12-12 11:07:43.000','2026-12-12 11:07:33.276'),(39,8,'c085143e202fd1c4bbaa69a231f9146b805ebb954bfc82f48f419845010eb998','2026-12-19 06:08:03.065','2026-12-12 11:08:09.000','2026-12-12 11:08:03.074'),(40,2,'2c5b69c2e13c2a134d4fde9d5155aa3364b9cbf44c791e219de4525650d83fce','2026-12-19 06:08:42.920','2026-12-12 11:09:18.000','2026-12-12 11:08:42.924'),(41,8,'a5e1721ce9b114d894640928efaf97dda149d2af8b78154782bb821a98419155','2026-12-19 06:09:32.468','2026-12-12 11:09:43.000','2026-12-12 11:09:32.473'),(42,2,'965d93a699cdd844afff481a3d6781bb8d3845791965165bf1998b988333bc1f','2026-12-19 06:09:52.258','2026-12-12 12:40:43.000','2026-12-12 11:09:52.262'),(43,3,'2529d881e63a16db1383ba268048afe8f1aa85b58e93fc5f423253fed6761d5c','2026-12-19 07:40:54.875','2026-12-12 12:41:14.000','2026-12-12 12:40:54.881'),(44,2,'7def842a77a13b75bfb0749a4c43bdc921127c5a5676fcbd46824352b6dfd2da','2026-12-19 07:41:24.093','2026-12-12 14:11:05.000','2026-12-12 12:41:24.100'),(45,3,'ffd37105d7688fb1cbf5b160c90f449cc0292e5a85c4ad6c9528955db228dc73','2026-12-19 09:11:20.763','2026-12-12 14:11:38.000','2026-12-12 14:11:20.768'),(46,2,'1583f95c2c8fcfca8597f58f2c54eda9294f5dea67965733d30eed188b25fe93','2026-12-19 09:11:51.387',NULL,'2026-12-12 14:11:51.391'),(47,2,'9b019c930b45a06ddb8718138101fe21b960b4ef0c512cf3272e5f06bd703c12','2026-12-21 05:27:17.271','2026-12-14 15:55:01.000','2026-12-14 10:27:17.320'),(48,2,'c49fefe58f29e1c1bdb9bb2442efee4be2673e5b43c754f15d04bd80ea268ffd','2026-12-21 10:55:22.151','2026-12-14 15:58:44.000','2026-12-14 15:55:22.196'),(49,3,'29d11292119fd0c594447f1eaf5aa34cdde4303f2fe614be30426df962e18e3e','2026-12-21 10:58:54.912','2026-12-14 16:03:20.000','2026-12-14 15:58:54.919'),(50,2,'66ae64b711d16cf7150b606beec17f08374c87df23b91ef86c434dc042c707d2','2026-12-21 11:03:33.445','2026-12-14 16:04:01.000','2026-12-14 16:03:33.450'),(51,3,'6ae58ac75d65dce81b4c23365c562a106a266b073d1440f76ba8f513bf9067af','2026-12-21 11:04:12.391','2026-12-14 16:04:36.000','2026-12-14 16:04:12.396'),(52,2,'98227d8037351951712a0a8c49d77005064840d6cd32fef4017097c1b07970a5','2026-12-21 11:04:55.615','2026-12-14 16:05:35.000','2026-12-14 16:04:55.620'),(53,3,'2bb02a7b198006f803da8a110787613b4c398f72708a6b1aed7e0f68c29c434b','2026-12-21 11:05:46.393','2026-12-14 16:06:00.000','2026-12-14 16:05:46.397'),(54,2,'55030cc41da505de1f6b308d47599f67f2f4e750a11a1159bb58c1fca77fefd8','2026-12-21 11:06:14.936','2026-12-14 16:06:34.000','2026-12-14 16:06:14.940'),(55,3,'d11082ec53b588fec252272f9b0a3e35a3ee656ad3f5660f9d3777d354debd14','2026-12-21 11:06:43.582','2026-12-14 16:22:49.000','2026-12-14 16:06:43.587'),(56,2,'915996a1193efa03892c640b212641246bdecced2f3a58096a5babbf74bbb94b','2026-12-21 11:23:02.465','2026-12-14 16:25:57.000','2026-12-14 16:23:02.471'),(57,3,'5f6ceab2398f91e1282aa219f585032ecd91d95f312697a37db5407c13e93068','2026-12-21 11:26:08.230','2026-12-14 16:28:37.000','2026-12-14 16:26:08.235'),(58,2,'2fb27c46450c917c906e32685eaa1d7ca639be4821cef4d6709b86a70320d53b','2026-12-21 11:28:52.706','2026-12-14 16:29:26.000','2026-12-14 16:28:52.717'),(59,3,'3d2fa87b65890154038aa3bcbd34a9461bae658fd1e3fb013073eaef50348eb4','2026-12-21 11:29:37.986','2026-12-14 16:29:43.000','2026-12-14 16:29:37.991'),(60,2,'4ded2f1dbed23d3dc48b6dfbe2066163788f1c21db0bb49b90c91c4080d4ef7a','2026-12-21 11:29:57.725','2026-12-14 16:33:21.000','2026-12-14 16:29:57.729'),(61,3,'2ea15541d49612ade4fa1640236494a99fbbd27380a7bc24643b88330d33a4d2','2026-12-21 11:33:32.350','2026-12-14 16:33:38.000','2026-12-14 16:33:32.355'),(62,2,'d8f46b89a1b20506add90bd8050418af04f2c6db1a4f195a12c8eb2fd23a0fc1','2026-12-21 11:33:49.725',NULL,'2026-12-14 16:33:49.729'),(63,2,'4cbf933f0f39941acd4ef0a9585f6e6ee02395e75ad1830418eb920aeeb9ef33','2026-12-21 11:59:36.963','2026-12-14 16:59:41.000','2026-12-14 16:59:37.012'),(64,2,'ed7f92ae8e30e0c2ac8124fd2f6fb6b702c2b7079267655b796ad7d123061045','2026-12-22 04:41:18.761','2026-12-15 10:36:28.000','2026-12-15 09:41:18.791'),(65,3,'abc9c8002c75e6f0f9b05b44bce05f839214a3377f4d646c960c226cce792cab','2026-12-22 05:36:40.549','2026-12-15 10:37:44.000','2026-12-15 10:36:40.560'),(66,2,'026161e0af5ae05f8793a3c9c9796f00cac5593c6e701b0601a5f29834e06dc7','2026-12-22 05:37:57.543','2026-12-15 11:22:01.000','2026-12-15 10:37:57.547'),(67,3,'ebbf0064794123847339d5f51a208be5c68bacd3d88f98182d30b7a842210d44','2026-12-22 06:22:12.960','2026-12-15 12:33:42.000','2026-12-15 11:22:12.968'),(68,2,'9850e243f2910e18b3f65f9e011b00d4f4c52fdac318fcdc66eb008ec15a7a79','2026-12-22 07:33:53.446','2026-12-16 11:01:50.000','2026-12-15 12:33:53.467'),(69,2,'d2ac72a1c9d953a7f343a68dede39191ff6c51b89cf5fc372c3b7c2a634dd2f0','2026-12-23 06:02:04.282','2026-12-17 10:48:37.000','2026-12-16 11:02:04.303'),(70,2,'2ae4e479789a5d49ef60456c4340c609057deb9757b3dd43c5e43878ce4006c8','2026-12-24 05:48:54.185','2026-12-17 10:58:17.000','2026-12-17 10:48:54.220'),(71,3,'a003ef2ab006f793ab362759a9636ede558a9ca31ab54d1dbf98a6b09fbc4c6d','2026-12-24 05:58:28.409','2026-12-17 10:58:36.000','2026-12-17 10:58:28.416'),(72,2,'0f2603cf4b91c7012a0c076535973fbab2d8ed7cea96fa5f0762aa6ac8928703','2026-12-24 05:58:45.860','2026-12-17 11:00:01.000','2026-12-17 10:58:45.867'),(73,3,'a2ca60b751a1384528e5c5991be9f1c491c158f166d17844c3fd6a4705ef4df7','2026-12-24 06:00:12.963','2026-12-17 11:00:49.000','2026-12-17 11:00:12.970'),(74,2,'e5bf045641a77968560bdec41236e9d0ddeb358a01a31d396dcb6cf9c4a57234','2026-12-24 06:01:03.826','2026-12-17 16:46:05.000','2026-12-17 11:01:03.830'),(75,2,'53f734df1800c4397273d025f4c2f3c92aadd89ca2922c83b451e3391fa6e668','2026-12-25 05:19:37.291','2026-12-18 10:26:30.000','2026-12-18 10:19:37.350'),(76,2,'4d7c8b4dec9803bcb4b6eb56c05e44dad18a8e9fab460f8555d377598d1837ac','2026-12-25 05:27:40.861','2026-12-18 11:37:28.000','2026-12-18 10:27:40.872'),(77,3,'2e93304139c726fb4309383c827fa143ec19d39e33d7ef4c4c04d8257213eddb','2026-12-25 06:37:39.308','2026-12-18 11:38:11.000','2026-12-18 11:37:39.316'),(78,2,'d2d3500849b794cc37ddc90c1a97dcbbfed8cf6a2835ad544af07bccf1a4f18b','2026-12-25 06:38:20.899','2026-12-18 11:39:30.000','2026-12-18 11:38:20.903'),(79,2,'085a0bcbfaa17ae999a93502e7263aa56a480036de44ca9ebc7a943f293cc216','2026-12-25 06:39:39.529','2026-12-18 11:43:26.000','2026-12-18 11:39:39.534'),(80,3,'fa5cb7cb981b712746cae33ba1d9fcdf7f8f9cbcca40b51f1c9873857671293a','2026-12-25 06:43:38.159','2026-12-18 11:43:57.000','2026-12-18 11:43:38.164'),(81,2,'33b0a613946a30301e3874782695e8dcba6ae4b5e47adebef78341e64984334f','2026-12-25 06:44:09.444','2026-12-18 11:44:53.000','2026-12-18 11:44:09.451'),(82,3,'7ddf6d431e07ff5ae8afd4c218b203483d2b4b36b9e927f6059e0e7d2917ddda','2026-12-25 06:45:04.011','2026-12-18 11:45:22.000','2026-12-18 11:45:04.015'),(83,2,'a011104a8609b218ed726dbf324a478ba71888dbf9e37f9b148fbb3b85c2406d','2026-12-25 06:45:32.780','2026-12-18 12:59:57.000','2026-12-18 11:45:32.787'),(84,3,'bf7d884431edf0b97c0f4b1a2b7a94b334af816ab3697cd41e21751d5a6c471a','2026-12-25 08:00:08.693','2026-12-18 13:00:19.000','2026-12-18 13:00:08.705'),(85,2,'8f9356077707c4fd347143a5e7b1605d64696410eb88157eef7777e73956e307','2026-12-25 08:00:36.229','2026-12-18 13:01:27.000','2026-12-18 13:00:36.233'),(86,3,'6387552522819dc91901ae5985008b484305a999526b77d012c8d7efc5553bf1','2026-12-25 08:01:37.135','2026-12-18 13:01:53.000','2026-12-18 13:01:37.140'),(87,2,'7387ff4599705be56d2a6c72e97a064e454694e1c44c9f00e7cb4f1ea94fdc6c','2026-12-25 08:02:06.195','2026-12-18 13:04:30.000','2026-12-18 13:02:06.205'),(88,3,'1d36548b7883aa06d290fbd5762c738e879328272b197b8d81ef5077a924f086','2026-12-25 08:04:46.837','2026-12-18 13:05:15.000','2026-12-18 13:04:46.841'),(89,2,'a108290ed778994cfa909161bc989d558ce00f2c8e50488d8c2242cbb3cfc9c9','2026-12-25 08:05:25.953','2026-12-18 14:27:37.000','2026-12-18 13:05:25.957'),(90,3,'dcdaf63eb41081045883987d708c8722d0ccc86681e1cbbeb5ec6aefa233f000','2026-12-25 09:27:47.401','2026-12-18 14:28:04.000','2026-12-18 14:27:47.422'),(91,2,'109d4f5833099b2dd2558c2f5d37be993541856fef327fddad9a14a126ea4e02','2026-12-25 09:28:13.365','2026-12-18 14:31:36.000','2026-12-18 14:28:13.375'),(92,3,'8376cba0bd4d69be5df92cee3afe0c45838b595f517e5e5d37deb9b144221dc8','2026-12-25 09:31:47.122','2026-12-18 14:46:31.000','2026-12-18 14:31:47.129'),(93,3,'2c8342cf23c413de8e77509750c93b3379e5ae59cc4de5967d1b43e0fce59188','2026-12-25 09:47:20.301','2026-12-18 14:47:37.000','2026-12-18 14:47:20.304'),(94,9,'d5d4c8c00aef4f036ef56e69436f4be00139e5a6a5eae90f91b3cd22103455d7','2026-12-25 09:47:45.367','2026-12-18 14:50:41.000','2026-12-18 14:47:45.373'),(95,3,'a94fee4c76bb9fc52b4398d803b24893af1ac178ac5e35d7d3e7479359bd5082','2026-12-25 09:50:49.531','2026-12-18 14:51:41.000','2026-12-18 14:50:49.534'),(96,9,'4203ed5cd07e304b08054570fcf9eb8dffe1bb8683f0534a85bdc7e525f008aa','2026-12-25 09:51:48.954','2026-12-18 14:52:11.000','2026-12-18 14:51:48.960'),(97,2,'645e92d80300ae07465b2710c89cbdc41f10741ece57dc540636a82e519455c8','2026-12-25 13:49:11.940','2026-12-18 21:43:31.000','2026-12-18 18:49:11.974'),(98,2,'42d0655274950933278ae286137756120d00caaf99f85ca02986f67f4c23820d','2026-12-25 17:03:03.635',NULL,'2026-12-18 22:03:03.677'),(99,2,'7a465340ad4400304cea12a00b43ab339c38494b5649358c508f46d79e205e76','2026-12-26 04:50:36.712','2026-12-19 10:00:13.000','2026-12-19 09:50:36.770'),(100,3,'444d9d7cf6d47176f98a7fbe0b0e835be0c3f6ad33d93500a5b41222d840b1b6','2026-12-26 05:00:33.775','2026-12-19 10:00:42.000','2026-12-19 10:00:33.781'),(101,3,'65487f3760f83f40c08531b1b7732c24434b8d3fdd78873249ac3d0542ccd51f','2026-12-26 05:05:32.841','2026-12-19 10:06:26.000','2026-12-19 10:05:32.848'),(102,2,'3d89aa55215eabf4c4c256a138764866121fa34bbf70c20299ec9ed9c59cd1dd','2026-12-26 05:06:36.664','2026-12-19 11:32:51.000','2026-12-19 10:06:36.666'),(103,3,'e6824e825c325ec89d95c7ec1f74b070b670fe7f9b0ad554577ccfaa294f9bbd','2026-12-26 06:33:01.115','2026-12-19 11:33:20.000','2026-12-19 11:33:01.127'),(104,2,'455ba8bb80a0803bc335f4ac38b34a410594a12dd32da20132854b4164007951','2026-12-26 06:33:37.182','2026-12-20 15:46:24.000','2026-12-19 11:33:37.186'),(105,2,'968d2943e0f7e140bda6babb18cc69229be5713287fdb16649ccf2e26950149d','2026-12-27 10:53:25.684','2026-12-20 20:30:31.000','2026-12-20 15:53:25.723'),(106,2,'ecf90301cd948ce6ea727fcc2ab8c3fe95997ae1d45598d86dc1389b9cc1f494','2026-12-28 04:34:49.686','2026-12-22 20:38:25.000','2026-12-21 09:34:49.738'),(107,2,'a9340ae78fe87ec35a09b83a4c3f1aeafa170bb2ea61ad92379af5ce8057df9f','2026-12-29 15:39:29.116','2026-12-22 20:41:24.000','2026-12-22 20:39:29.132'),(108,10,'8e13355ecd0e542996d7b659e7bdc8d50a5b063c9f2752c67f9908525f8e6389','2026-12-29 15:41:35.441','2026-12-22 20:47:08.000','2026-12-22 20:41:35.441'),(109,2,'de10f07adf15090963b4bfe4d8e9154191b07e17bcc01333a8c8c1ce56f72791','2026-12-29 15:47:19.258','2026-12-22 20:54:01.000','2026-12-22 20:47:19.258'),(110,10,'a275f7ccebf89dc587ed4f300dc4904ead0a34f7a04c666b05da8bd2d7dcdad8','2026-12-29 15:54:12.724','2026-12-22 21:01:21.000','2026-12-22 20:54:12.729'),(111,2,'d5297d9628924887472dd35180cbcc88ba9afd2640096667fba6520b2a438149','2026-12-29 16:01:30.780','2026-12-22 21:06:51.000','2026-12-22 21:01:30.780'),(112,10,'3ce66908fcdb4237b113146c2652b4bf4b2f70ae91834484b542dfd90190a37f','2026-12-29 16:07:01.788','2026-12-22 21:16:01.000','2026-12-22 21:07:01.789'),(113,2,'037cf449816fa6654956bfbd52814a4533550d7488e1949c9118062a50c1463c','2026-12-29 16:16:12.000','2026-12-22 21:17:47.000','2026-12-22 21:16:12.003'),(114,10,'7bcb5d3a9e2135b33a5e46ad28c8ade3224113cab39a61e3794b8f7731a7d1db','2026-12-29 16:18:00.796','2026-12-22 21:19:32.000','2026-12-22 21:18:00.798'),(115,2,'2939ab9e0cb298fd62016734a0735ddc919758f3df843d235fc037e2a0dc3175','2026-12-29 16:19:47.732','2026-12-22 21:33:56.000','2026-12-22 21:19:47.735'),(116,2,'87344b7b0598a99d039b39b2959e1b1da42b39cb55c245d56abe698028135099','2026-12-29 16:34:07.067','2026-12-23 12:20:45.000','2026-12-22 21:34:07.071'),(117,10,'4e5b176afad2ea8197f92bd6e8281e2062ce457bcb06abbe6460c33611e44efe','2026-12-30 07:21:00.716','2026-12-23 12:21:21.000','2026-12-23 12:21:00.736'),(118,2,'68ee26ff060bb22e2f9dd1600748aefae58bf04361bf8f067bbc07265b7edef7','2026-12-30 07:21:31.565','2026-12-23 12:34:37.000','2026-12-23 12:21:31.571'),(119,10,'0d626fb2bc41a1ef8376f637e86e6af3a10353f3c7d713d08417d4a056ae4ffa','2026-12-30 07:34:54.188','2026-12-23 12:42:13.000','2026-12-23 12:34:54.206'),(120,2,'dbf5e0646cef4f53f624c7477458cb3bb9c5ff232d9eb1b7f2e4dabf2d4ed13b','2026-12-30 07:42:24.662','2026-12-23 12:42:44.000','2026-12-23 12:42:24.670'),(121,10,'96d8adb8e786a8a518321e9cc9c03bc62ce08140f4fb04ce15ed741cea3d8704','2026-12-30 07:42:54.545','2026-12-23 12:43:15.000','2026-12-23 12:42:54.549'),(122,2,'b0678eff90cebacb651f2313277b4432cc1ba8ac42a29b1338017d5464e3f82b','2026-12-30 07:43:36.620','2026-12-23 12:44:10.000','2026-12-23 12:43:36.624'),(123,10,'cd14bf6965ade46e62be59b422107542dc7348f005728978802da173587694d0','2026-12-30 07:44:20.947','2026-12-23 12:44:33.000','2026-12-23 12:44:20.951'),(124,2,'e6fc6b30038e043c3682166762f99e03da21c396bc0ee3665c69e9f9ceeec391','2026-12-30 07:44:48.184','2026-12-23 12:45:11.000','2026-12-23 12:44:48.189'),(125,10,'8fdaf2b0e120bcd73587f6cfc1dcff4ce0fb0a703d679fdd7d9ae464f4a4aede','2026-12-30 07:45:21.138','2026-12-23 12:50:34.000','2026-12-23 12:45:21.143'),(126,2,'133925da888b9a5266c2342056e52c7b6564857866b26d741c876ca6fd5c97d6','2026-12-30 07:50:45.924','2026-12-23 12:54:53.000','2026-12-23 12:50:45.930'),(127,10,'6d8f5f9a83f9061d81f4e4db9a9fe938d29923c00a8e92f30d692f0ea6274bfe','2026-12-30 07:55:04.094','2026-12-23 12:56:01.000','2026-12-23 12:55:04.098'),(128,2,'e7085f7b06fbc39afd02750c4f59d7d323fad3df1cf6c460326031ceee29345b','2026-12-30 07:56:10.797','2026-12-23 12:56:16.000','2026-12-23 12:56:10.805'),(129,10,'40acddb1579aa8e8ed1ee107f7341b33a5e1a8bcd0ff4a95202b6f7689cf9678','2026-12-30 07:56:25.263','2026-12-23 12:59:02.000','2026-12-23 12:56:25.269'),(130,2,'90dc1913dcaf911a74914ac8156315cfd34c7e07511de030bd732105bc46ce84','2026-12-30 09:04:48.461','2026-12-23 14:05:12.000','2026-12-23 14:04:48.465'),(131,10,'9d8d1769eb10ee96257d6a5a21d57248b730b3dc09d82ef3068a138a2edeff91','2026-12-30 09:05:23.485','2026-12-23 14:05:52.000','2026-12-23 14:05:23.488'),(132,2,'1fe77ca3167cec7f6954977ce1fe57c1d69c5d2fa4bfb90da24b5d0d558533f2','2026-12-30 09:06:03.867','2026-12-23 14:06:27.000','2026-12-23 14:06:03.871'),(133,10,'70ff2162322da44ee1d893bf42559ba0ce460e12d1e6459af3e96fbd06be22a0','2026-12-30 09:06:38.096','2026-12-23 14:07:11.000','2026-12-23 14:06:38.100'),(134,2,'8629928eac97e68a915b99aec34f8a55445fa8439e0918db8230fffae9d0830e','2026-12-30 09:07:23.438','2026-12-23 14:07:47.000','2026-12-23 14:07:23.444'),(135,10,'15f912a2fe748edd1065d79cfbcb9955e310a956726c792696f84511fe448bde','2026-12-30 09:07:58.506','2026-12-23 14:08:17.000','2026-12-23 14:07:58.510'),(136,10,'2f6b6a9692f648c07029dedb7c9af7af8de0e8a8863cc717beff503dab265524','2026-12-30 09:08:54.234','2026-12-23 14:18:59.000','2026-12-23 14:08:54.239'),(137,2,'fe640e83689773003ed843badd4a499e6783157a0e2a778a7b21b830c70a6ae7','2026-12-30 09:19:09.125','2026-12-23 14:19:17.000','2026-12-23 14:19:09.129'),(138,10,'56d537552cfe56c280c1c9e45c762df5e369afa72adfe322215d10099e59fde5','2026-12-30 09:19:33.266','2026-12-23 14:19:44.000','2026-12-23 14:19:33.270'),(139,2,'30ec522b88e5b1e0208b492cdac21dacbb136d9f632492dd6babd9777bf2699a','2026-12-30 09:19:57.659','2026-12-23 14:27:51.000','2026-12-23 14:19:57.663'),(140,10,'fae1c73d6747513f50a316445097cf6b08edf3365d1e3cd4912164a869fc2407','2026-12-30 09:28:00.623','2026-12-23 14:30:10.000','2026-12-23 14:28:00.627'),(141,10,'4bd75351fa25ae989d28adfa5bc113569e9ba0b6e71f58573d13ed1e7bb336bd','2026-12-30 09:30:21.875','2026-12-23 14:36:16.000','2026-12-23 14:30:21.879'),(142,2,'fa233c910d86a6c0dad817f89d8c5c397cf5d83888e718ad9ca4af80194d03c2','2026-12-30 09:36:26.905','2026-12-23 14:36:52.000','2026-12-23 14:36:26.910'),(143,10,'d43ff64867634d1e942b376c45fcebc948cb1b7e3214e0fbbb07a8f3090f7aaf','2026-12-30 09:37:02.072','2026-12-23 14:37:07.000','2026-12-23 14:37:02.077'),(144,2,'cee8f6f7da231cdafd493d07f854a76127d86c6884f0fdba8c266e4761428504','2026-12-30 09:37:18.590','2026-12-23 14:57:45.000','2026-12-23 14:37:18.594'),(145,10,'04bbbf0d738d73f8d5392d1505c10a090b9eaa2f108f35df2fa04d7b79212325','2026-12-30 09:57:54.982','2026-12-23 14:58:11.000','2026-12-23 14:57:54.987'),(146,2,'554dd08aefc14406eec866dd643d0050b59098c315ece896c926a8ebb469e1b5','2026-12-30 09:58:23.587','2026-12-23 14:58:28.000','2026-12-23 14:58:23.594'),(147,2,'ea1bcba0733485d49a470856aed632bcd77a2d72267326e8cedb564cdb0a67d5','2026-12-30 09:58:39.981','2026-12-23 14:58:56.000','2026-12-23 14:58:39.984'),(148,10,'9396bb303af2559dc533800006daba81c369b19941f2410c67364248cf958619','2026-12-30 09:59:09.768','2026-12-23 14:59:30.000','2026-12-23 14:59:09.772'),(149,2,'701ba1cbe875b1f0202525dacdbfe21bdf95213e6969e63d7aa56c5c2b2fb144','2026-12-30 09:59:44.171','2026-12-23 15:01:10.000','2026-12-23 14:59:44.174'),(150,10,'9f1ad889a9a7e9c3d4f20b0b4163e6955e9b67e656cdf423a20f1ba00b72b3a2','2026-12-30 10:01:19.566','2026-12-23 15:01:27.000','2026-12-23 15:01:19.570'),(151,2,'85fd2caad8f5e3be5eb24277df911445308b4509e981a6872c00047c26829a70','2026-12-30 10:01:39.704','2026-12-23 15:13:21.000','2026-12-23 15:01:39.709'),(152,2,'5313ae2f020ddddbbe3b06a8fc701a175dc612764b7972ca56f830db9b172cd5','2026-12-30 10:13:31.425','2026-12-23 15:13:51.000','2026-12-23 15:13:31.428'),(153,10,'5bf15a356ff385ce0840ef6f8de7335f8bb4a75ec23a08e7af8d1a4ad044171f','2026-12-30 10:14:11.109','2026-12-23 15:16:48.000','2026-12-23 15:14:11.112'),(154,2,'b9396ef64d7f2c5ff6a5f56601a3b7423c6e79bcad21f6cde3e8620567c5dc9e','2026-12-30 10:17:02.052','2026-12-23 15:18:17.000','2026-12-23 15:17:02.056'),(155,10,'d3fd75ef494b116d1b5e8f39e9ae7c4b802d993babdd1f8f5d125187470f062e','2026-12-30 10:18:26.847','2026-12-23 15:20:44.000','2026-12-23 15:18:26.851'),(156,2,'83f2a332651bbcb6a70d569816c61d6b4a654dc2998a5b8654b44df12784e3d2','2026-12-30 10:20:54.145','2026-12-23 15:21:17.000','2026-12-23 15:20:54.149'),(157,10,'debd6e5fcd56a943098350818a4afabc361c6e30dd59be309101fb6ce84cb904','2026-12-30 10:21:29.113','2026-12-23 15:32:44.000','2026-12-23 15:21:29.117'),(158,2,'1f1b644eb2f14f8ee676ddb9977fc3276c83d8a4bbd3660643b4104697607e29','2026-12-30 10:32:57.705','2026-12-23 15:33:19.000','2026-12-23 15:32:57.709'),(159,10,'b3ae184386fdb234151f9c339ff5ef704d4fae4398d1ea540dd4aa50d51aa4e6','2026-12-30 10:33:29.736','2026-12-23 15:36:09.000','2026-12-23 15:33:29.740'),(160,2,'27fa34e9e659c43be95a98efb521714af8371b482bd99005da13e4722298c851','2026-12-30 10:36:21.905','2026-12-23 15:36:41.000','2026-12-23 15:36:21.909'),(161,10,'29b4f63008100dc523a6f9e28c118eb543365fec8885289d1aaf0e1792c93f3c','2026-12-30 10:36:52.916','2026-12-23 15:37:12.000','2026-12-23 15:36:52.920'),(162,2,'973610c18587a0418472f46d5903007b0171fa64bf3407672d3a2562b11948b8','2026-12-30 10:37:27.130','2026-12-23 15:38:09.000','2026-12-23 15:37:27.137'),(163,10,'d8a3c70913bb5e3a1c5037443fffde5db9abf29e1ae776bddf09fdf32e0333fe','2026-12-30 10:38:19.798','2026-12-23 15:38:58.000','2026-12-23 15:38:19.801'),(164,2,'30d03cef649b5be43392bbb88b3f103c12f3440749eddf4f12c4a9faa7a9fc56','2026-12-30 10:39:10.590','2026-12-23 16:00:20.000','2026-12-23 15:39:10.594'),(165,10,'81ad7723f3fdee3d7607d1e84fac8280f7daa8c5cd05575e1ace2515fa0e54b5','2026-12-30 11:00:30.961','2026-12-23 16:08:50.000','2026-12-23 16:00:30.965'),(166,2,'134daed5de54a755d6e72f13682969aa0603ad1a5c4f7f465cf55fb50af40549','2026-12-30 11:08:59.784','2026-12-23 16:09:31.000','2026-12-23 16:08:59.788'),(167,10,'bd78f7a13e896baa31537edb3b1a4fe96a3132236e4193e1031d5d416111944a','2026-12-30 11:09:40.744','2026-12-23 16:42:38.000','2026-12-23 16:09:40.748'),(168,10,'226c8fdfed35970745406a3a5036512d275556ef13663b25b5ac528ef87dfa4d','2026-12-30 11:42:52.045','2026-12-23 20:25:51.000','2026-12-23 16:42:52.052'),(169,2,'85af45c2e14cba79eafc91d722e354d63ed33198674179ebfad3cf2276ac4a96','2026-12-30 15:26:02.940','2026-12-23 20:26:09.000','2026-12-23 20:26:02.963'),(170,2,'08d5d898c05a35a4b8c6cb32c6bb37938ea712cec15e27812aa180ea777ea3a4','2026-12-30 15:26:21.536','2026-12-23 20:26:53.000','2026-12-23 20:26:21.545'),(171,10,'396aba27a156684e6d0c054312668a701e254276a266d3e9cf81af6c2b6412b7','2026-12-30 15:27:03.533','2026-12-23 20:27:44.000','2026-12-23 20:27:03.538'),(172,2,'cee2e525054d6021526bf9e9530b10341e6a31e78259d5033d87a64bf566c2aa','2026-12-30 15:27:58.881','2026-12-23 20:37:47.000','2026-12-23 20:27:58.886'),(173,10,'170ef2c8b778a0b81faf5c5ba5800592eedcd6aa1f3ddba72da68cc6afa55400','2026-12-30 15:37:58.404','2026-12-23 20:39:01.000','2026-12-23 20:37:58.410'),(174,2,'4799a686c2e3f4da76ac96a6eae43e732abd7c415f0e44970555de73df565951','2026-12-30 15:39:10.428','2026-12-23 20:49:32.000','2026-12-23 20:39:10.434'),(175,10,'e0d9ca0197bda1fdc353fb38f42c7256616f56137f40ca8798c0bf4d37c44c95','2026-12-30 15:49:42.141','2026-12-23 21:09:42.000','2026-12-23 20:49:42.149'),(176,2,'48ed50c3afbd18dd2346a7a9acde01e6840aba4e2eb5c4a9d5619b5d4c530ee4','2026-12-30 16:09:52.127','2026-12-23 21:10:34.000','2026-12-23 21:09:52.134'),(177,10,'f0de1baa3115570cd5bebcff5a97c30314a4a22041a70c4aa3a04a9f6e5fe6d6','2026-12-30 16:10:44.131','2026-12-23 21:14:55.000','2026-12-23 21:10:44.137'),(178,2,'95850b3185d2a7bac33d70fdfef2fbac432f6a7e142880a6ee52c500332f867b','2026-12-30 16:15:05.936','2026-12-23 21:15:36.000','2026-12-23 21:15:05.945'),(179,10,'ec5a6be8c2459e44a6be74caeeae3d76af4d377b98b761a378aaeb0d6c30837d','2026-12-30 16:15:46.885','2026-12-24 11:11:50.000','2026-12-23 21:15:46.889'),(180,2,'cb87835bb5fa42eac834163bf549fcbd458950f9c39ba4e37c14ccab9bcc01f7','2026-12-31 06:12:00.557','2026-12-24 14:50:52.000','2026-12-24 11:12:00.578'),(181,10,'d5e2665c09b15ca0288e43783257e36e1066ac5297abfaad708267c74d16c9b2','2026-12-31 09:51:05.351','2026-12-24 14:53:18.000','2026-12-24 14:51:05.370'),(182,2,'c6d12583d7de250492f510ae72d97d71c7b1308b401a8727447623b3dc52d495','2026-12-31 09:53:42.632','2026-12-24 14:54:12.000','2026-12-24 14:53:42.638'),(183,10,'9734f0c04d65987207954e8a022b9d5584c7b1992f9c46723de4bc5d96e533ad','2026-12-31 09:54:22.240','2026-12-24 14:55:04.000','2026-12-24 14:54:22.245'),(184,2,'758e97fa485b9654760fbe73d421bbbd76f274a782bfcc50fa76686d5dbf21f6','2026-12-31 09:55:13.747','2026-12-24 15:20:50.000','2026-12-24 14:55:13.751'),(185,10,'fc062e6087fddae5b5c3d571d79b25b87fc98456d448f12c8baeff589eb5071e','2026-12-31 10:21:00.644','2026-12-24 15:21:14.000','2026-12-24 15:21:00.650'),(186,2,'b0422fd89f40046290ff58d8549155cc5abd55aa29c2c08b45a970e2c448cba2','2026-12-31 10:21:25.331','2026-12-24 15:21:46.000','2026-12-24 15:21:25.337'),(187,10,'41f18bd9b8914165f0c8ed6e84f7c02fffb33d1087e68b04c5e1d8a4c4df6070','2026-12-31 10:21:56.688','2026-12-24 15:58:06.000','2026-12-24 15:21:56.694'),(188,2,'e5ae0d4eeb15af51b40f2c43b05e6ad498a89a4743bd38024c0c333fe35655b0','2026-12-31 10:58:17.220','2026-12-24 16:05:28.000','2026-12-24 15:58:17.226'),(189,10,'4751b7ae2b931542cf1cf69def061f5bae6bb89d82145e9d1e4bd82734462678','2026-12-31 11:05:37.725','2026-12-24 16:14:41.000','2026-12-24 16:05:37.730'),(190,3,'0ddcdeb5574600e65e552e5afaef7dd082d92bf194846a830e2d95ee9d04a2ed','2026-12-31 11:14:52.485','2026-12-26 10:44:59.000','2026-12-24 16:14:52.490'),(191,10,'ab3d7e2c1a920c63d4cfb55e56bccf4904896b02ce80a4ca82daa1789def2528','2027-01-02 05:45:12.804','2026-12-26 11:00:02.000','2026-12-26 10:45:12.823'),(192,2,'8c24f362277e1ab45768bac2119311546ebb6ed306f69d406f8a4638311d9955','2027-01-02 06:00:12.455',NULL,'2026-12-26 11:00:12.468');
/*!40000 ALTER TABLE `user_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_warehouse_access`
--

DROP TABLE IF EXISTS `user_warehouse_access`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_warehouse_access` (
  `user_id` bigint NOT NULL,
  `warehouse_id` bigint NOT NULL,
  `assigned_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`user_id`,`warehouse_id`),
  KEY `user_warehouse_access_warehouse_id_fkey` (`warehouse_id`),
  CONSTRAINT `user_warehouse_access_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `user_warehouse_access_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_warehouse_access`
--

LOCK TABLES `user_warehouse_access` WRITE;
/*!40000 ALTER TABLE `user_warehouse_access` DISABLE KEYS */;
INSERT INTO `user_warehouse_access` VALUES (3,2,'2026-12-17 10:57:53.509'),(4,1,'2026-12-15 14:18:42.080'),(5,3,'2026-12-18 10:44:28.828'),(6,3,'2026-12-15 14:18:42.080'),(8,3,'2026-12-15 14:18:42.080');
/*!40000 ALTER TABLE `user_warehouse_access` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `full_name` varchar(150) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` text NOT NULL,
  `role_id` bigint NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `employee_code` varchar(50) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'ACTIVE',
  `is_first_admin` tinyint(1) NOT NULL DEFAULT '0',
  `last_login_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `requested_role_id` bigint DEFAULT NULL,
  `approved_by` bigint DEFAULT NULL,
  `approved_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_employee_code_key` (`employee_code`),
  KEY `idx_users_requested_role` (`requested_role_id`),
  KEY `idx_users_status` (`status`),
  KEY `users_role_id_fkey` (`role_id`),
  KEY `users_approved_by_fkey` (`approved_by`),
  CONSTRAINT `users_approved_by_fkey` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`),
  CONSTRAINT `users_requested_role_id_fkey` FOREIGN KEY (`requested_role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `users_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  CONSTRAINT `users_status_check` CHECK ((`status` in (_cp850'PENDING',_cp850'ACTIVE',_cp850'INACTIVE',_cp850'SUSPENDED',_cp850'REJECTED')))
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (2,'umer','umer@gmail.com','$2b$12$If1cV9JesDIsvSD2X/mHHu3YVHFfsxqLXxQr/gXNfj8xjl8Ytz3Gy',1,NULL,NULL,'ACTIVE',1,'2026-12-26 11:00:12.000','2026-12-10 07:48:12.911','2026-12-26 11:00:12.000',1,NULL,NULL),(3,'ali','ali@gmail.com','$2b$12$R.o/yh8HUVvhiwdWcqT8zumJVNIYWuEOeZQs/U9Blhesyu.BZfTf.',2,NULL,NULL,'ACTIVE',0,'2026-12-24 16:14:52.000','2026-12-10 11:05:02.004','2026-12-24 16:14:52.000',2,2,'2026-12-10 11:06:08.217'),(4,'rafeeq','rafeeq@gmail.com','$2b$12$TGa6MYONA0niakuqWNDcS.xj96XMaPcSsNVAzh4vN46S0sXIXWv6C',3,NULL,NULL,'ACTIVE',0,'2026-12-11 10:32:00.695','2026-12-10 14:48:25.681','2026-12-11 10:32:00.695',3,2,'2026-12-10 14:49:08.372'),(5,'bakir','bakir@gmail.com','$2b$12$FpSQB0nTFZOvl2oUbEhVRuIkeSeEe0q.kJPvFwVNBEfE21/4QM8u2',4,NULL,NULL,'ACTIVE',0,'2026-12-10 14:58:15.999','2026-12-10 14:57:21.729','2026-12-10 14:58:15.999',4,2,'2026-12-10 14:58:12.134'),(6,'rana','rana@gmail.com','$2b$12$s1DFAQK1FNoXEgqMNXK./.w9AnMIBRgTUDr2Ehm6BxUG4.mn08nle',3,NULL,NULL,'REJECTED',0,NULL,'2026-12-12 11:03:13.467','2026-12-12 11:16:42.000',NULL,NULL,NULL),(8,'rana','rana1@gmail.com','$2b$12$Vddti0w7cu8nJmZYO7VwneZtxTrXMH7V.P5U4pxggcHMwJp4lcera',3,NULL,NULL,'ACTIVE',0,'2026-12-12 11:09:32.000','2026-12-12 11:07:17.516','2026-12-12 11:16:42.000',NULL,2,'2026-12-12 11:07:40.000'),(9,'my','my@gmail.com','$2b$12$ev/9b7wt5ZuVXyV0IEj.uORCywsNEsiJHUFrWRiX7nyk29xfXF3cm',3,NULL,NULL,'ACTIVE',0,'2026-12-18 14:51:48.000','2026-12-18 14:47:03.020','2026-12-18 14:51:48.000',3,3,'2026-12-18 14:47:34.000'),(10,'shafiq','shafiq@gmail.com','$2b$12$t4kJIypkL5gs9jgMfiQ3JOeK4P9ifw5lrW/GGfgy10j/YKDK0U9/S',7,NULL,NULL,'ACTIVE',0,'2026-12-26 10:45:12.000','2026-12-22 20:39:10.789','2026-12-26 10:45:12.000',3,2,'2026-12-22 20:41:10.000');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicle_fitments`
--

DROP TABLE IF EXISTS `vehicle_fitments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicle_fitments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `variant_id` bigint NOT NULL,
  `tyre_size` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `width` smallint unsigned NOT NULL,
  `aspect_ratio` smallint unsigned NOT NULL,
  `rim_diameter` decimal(4,1) NOT NULL,
  `fitment_type` enum('OE','ALTERNATIVE') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OE',
  `is_approved` tinyint(1) NOT NULL DEFAULT '0',
  `product_id` bigint DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_by` bigint DEFAULT NULL,
  `updated_by` bigint DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vehicle_fitment` (`variant_id`,`tyre_size`,`fitment_type`),
  KEY `idx_vehicle_fitment_size` (`tyre_size`,`is_active`,`is_approved`),
  KEY `idx_vehicle_fitment_variant` (`variant_id`),
  KEY `idx_vehicle_fitment_product` (`product_id`),
  CONSTRAINT `fk_vehicle_fitment_product` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_vehicle_fitment_variant` FOREIGN KEY (`variant_id`) REFERENCES `vehicle_variants` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicle_fitments`
--

LOCK TABLES `vehicle_fitments` WRITE;
/*!40000 ALTER TABLE `vehicle_fitments` DISABLE KEYS */;
INSERT INTO `vehicle_fitments` VALUES (1,1,'205/55R16',205,55,16.0,'OE',1,NULL,'factory fitted tyre size',1,2,2,'2026-12-12 13:40:22.257','2026-12-12 13:40:33.386'),(2,1,'308/67R90',144,21,18.0,'OE',1,NULL,NULL,1,2,2,'2026-12-15 16:29:42.508','2026-12-15 16:29:51.964');
/*!40000 ALTER TABLE `vehicle_fitments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicle_manufacturers`
--

DROP TABLE IF EXISTS `vehicle_manufacturers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicle_manufacturers` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vehicle_manufacturer_name` (`name`),
  KEY `idx_vehicle_manufacturer_active` (`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicle_manufacturers`
--

LOCK TABLES `vehicle_manufacturers` WRITE;
/*!40000 ALTER TABLE `vehicle_manufacturers` DISABLE KEYS */;
INSERT INTO `vehicle_manufacturers` VALUES (1,'ali','usa',NULL,1,'2026-12-12 13:25:50.512','2026-12-12 13:25:50.512'),(2,'toyota','japan',NULL,1,'2026-12-15 16:33:31.955','2026-12-15 16:33:31.955');
/*!40000 ALTER TABLE `vehicle_manufacturers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicle_models`
--

DROP TABLE IF EXISTS `vehicle_models`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicle_models` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `manufacturer_id` bigint NOT NULL,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vehicle_model_name` (`manufacturer_id`,`name`),
  KEY `idx_vehicle_model_active` (`is_active`),
  CONSTRAINT `fk_vehicle_model_manufacturer` FOREIGN KEY (`manufacturer_id`) REFERENCES `vehicle_manufacturers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicle_models`
--

LOCK TABLES `vehicle_models` WRITE;
/*!40000 ALTER TABLE `vehicle_models` DISABLE KEYS */;
INSERT INTO `vehicle_models` VALUES (1,1,'rty',NULL,1,'2026-12-12 13:26:05.164','2026-12-12 13:26:05.164');
/*!40000 ALTER TABLE `vehicle_models` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicle_variants`
--

DROP TABLE IF EXISTS `vehicle_variants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicle_variants` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `model_id` bigint NOT NULL,
  `variant_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `year_start` smallint unsigned NOT NULL,
  `year_end` smallint unsigned DEFAULT NULL,
  `engine` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `body_type` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vehicle_variant` (`model_id`,`variant_name`,`year_start`),
  KEY `idx_vehicle_variant_years` (`year_start`,`year_end`),
  KEY `idx_vehicle_variant_active` (`is_active`),
  CONSTRAINT `fk_vehicle_variant_model` FOREIGN KEY (`model_id`) REFERENCES `vehicle_models` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicle_variants`
--

LOCK TABLES `vehicle_variants` WRITE;
/*!40000 ALTER TABLE `vehicle_variants` DISABLE KEYS */;
INSERT INTO `vehicle_variants` VALUES (1,1,'blue',2022,2030,'old','weak',NULL,1,'2026-12-12 13:26:31.075','2026-12-12 13:26:31.075');
/*!40000 ALTER TABLE `vehicle_variants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vendor_product_prices`
--

DROP TABLE IF EXISTS `vendor_product_prices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vendor_product_prices` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `vendor_id` bigint NOT NULL,
  `product_id` bigint NOT NULL,
  `purchase_price` decimal(14,2) NOT NULL,
  `currency` varchar(3) NOT NULL DEFAULT 'USD',
  `minimum_quantity` decimal(14,3) NOT NULL DEFAULT '1.000',
  `effective_from` date DEFAULT NULL,
  `effective_to` date DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `notes` text,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `fk_vendor_prices_product` (`product_id`),
  KEY `idx_vendor_product_lookup` (`vendor_id`,`product_id`,`is_active`),
  KEY `idx_vendor_product_effective` (`vendor_id`,`product_id`,`effective_from`,`effective_to`),
  CONSTRAINT `fk_vendor_prices_product` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_vendor_prices_vendor` FOREIGN KEY (`vendor_id`) REFERENCES `inventory_vendors` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_vendor_effective_dates` CHECK (((`effective_to` is null) or (`effective_from` is null) or (`effective_to` >= `effective_from`))),
  CONSTRAINT `chk_vendor_minimum_quantity` CHECK ((`minimum_quantity` > 0)),
  CONSTRAINT `chk_vendor_purchase_price` CHECK ((`purchase_price` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vendor_product_prices`
--

LOCK TABLES `vendor_product_prices` WRITE;
/*!40000 ALTER TABLE `vendor_product_prices` DISABLE KEYS */;
INSERT INTO `vendor_product_prices` VALUES (1,4,175,14.00,'GBP',1.000,'2026-12-24',NULL,1,'Updated from confirmed purchase invoice PUR-1798093403297','2026-12-24 11:24:37.153','2026-12-24 11:24:37.153'),(2,2,175,78.00,'USD',1.000,'2026-12-24',NULL,1,'Updated from confirmed purchase invoice PUR-1798103208591','2026-12-24 14:08:23.314','2026-12-24 14:08:23.314');
/*!40000 ALTER TABLE `vendor_product_prices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `warehouse_bins`
--

DROP TABLE IF EXISTS `warehouse_bins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `warehouse_bins` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `rack_id` bigint NOT NULL,
  `code` varchar(30) NOT NULL,
  `name` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `warehouse_bins_rack_code_unique` (`rack_id`,`code`),
  KEY `idx_warehouse_bins_rack` (`rack_id`),
  CONSTRAINT `warehouse_bins_rack_id_fkey` FOREIGN KEY (`rack_id`) REFERENCES `warehouse_racks` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `warehouse_bins`
--

LOCK TABLES `warehouse_bins` WRITE;
/*!40000 ALTER TABLE `warehouse_bins` DISABLE KEYS */;
INSERT INTO `warehouse_bins` VALUES (1,1,'123',NULL,1,'2026-12-11 11:23:26.796'),(2,1,'679',NULL,1,'2026-12-12 11:42:24.536'),(4,4,'BI78','my bin',1,'2026-12-15 10:54:36.944'),(5,5,'BON-101','bon',1,'2026-12-17 11:54:24.971'),(6,5,'B-901','bnine',1,'2026-12-18 10:42:43.271'),(7,6,'B-901','bon',1,'2026-12-19 10:50:46.032');
/*!40000 ALTER TABLE `warehouse_bins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `warehouse_racks`
--

DROP TABLE IF EXISTS `warehouse_racks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `warehouse_racks` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `warehouse_id` bigint NOT NULL,
  `code` varchar(30) NOT NULL,
  `name` varchar(100) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `warehouse_racks_id_warehouse_unique` (`id`,`warehouse_id`),
  UNIQUE KEY `warehouse_racks_warehouse_code_unique` (`warehouse_id`,`code`),
  KEY `idx_warehouse_racks_warehouse` (`warehouse_id`),
  CONSTRAINT `warehouse_racks_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `warehouse_racks`
--

LOCK TABLES `warehouse_racks` WRITE;
/*!40000 ALTER TABLE `warehouse_racks` DISABLE KEYS */;
INSERT INTO `warehouse_racks` VALUES (1,1,'R01','my',1,'2026-12-11 11:23:13.767'),(2,1,'R-01','my',1,'2026-12-12 11:43:58.481'),(4,2,'MY123','my',1,'2026-12-15 10:54:22.179'),(5,3,'RACK-901','my rack',1,'2026-12-17 11:54:09.283'),(6,4,'R-90','rack',1,'2026-12-19 10:48:47.831');
/*!40000 ALTER TABLE `warehouse_racks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `warehouse_transfers`
--

DROP TABLE IF EXISTS `warehouse_transfers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `warehouse_transfers` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `transfer_reference` char(36) NOT NULL,
  `transfer_code` varchar(40) NOT NULL,
  `product_id` bigint NOT NULL,
  `source_warehouse_id` bigint NOT NULL,
  `destination_warehouse_id` bigint NOT NULL,
  `quantity` decimal(14,3) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'PENDING',
  `notes` text,
  `review_notes` text,
  `requested_by` bigint NOT NULL,
  `reviewed_by` bigint DEFAULT NULL,
  `requested_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `reviewed_at` datetime(3) DEFAULT NULL,
  `source_bin_id` bigint DEFAULT NULL,
  `destination_bin_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_transfer_reference` (`transfer_reference`),
  UNIQUE KEY `uq_transfer_code` (`transfer_code`),
  KEY `idx_transfer_status` (`status`),
  KEY `idx_transfer_source` (`source_warehouse_id`),
  KEY `idx_transfer_destination` (`destination_warehouse_id`),
  KEY `idx_transfer_product` (`product_id`),
  KEY `fk_transfer_requester` (`requested_by`),
  KEY `fk_transfer_reviewer` (`reviewed_by`),
  CONSTRAINT `fk_transfer_destination` FOREIGN KEY (`destination_warehouse_id`) REFERENCES `warehouses` (`id`),
  CONSTRAINT `fk_transfer_product` FOREIGN KEY (`product_id`) REFERENCES `inventory_products` (`id`),
  CONSTRAINT `fk_transfer_requester` FOREIGN KEY (`requested_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_transfer_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_transfer_source` FOREIGN KEY (`source_warehouse_id`) REFERENCES `warehouses` (`id`),
  CONSTRAINT `chk_transfer_quantity` CHECK ((`quantity` > 0)),
  CONSTRAINT `chk_transfer_status` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'APPROVED',_utf8mb4'REJECTED',_utf8mb4'CANCELLED'))),
  CONSTRAINT `chk_transfer_warehouses` CHECK ((`source_warehouse_id` <> `destination_warehouse_id`))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `warehouse_transfers`
--

LOCK TABLES `warehouse_transfers` WRITE;
/*!40000 ALTER TABLE `warehouse_transfers` DISABLE KEYS */;
INSERT INTO `warehouse_transfers` VALUES (1,'4909129d-c057-47d8-9a84-69d419e95745','TRF-1797068163608-4909129D',172,1,2,10.000,'APPROVED',NULL,NULL,2,2,'2026-12-12 14:36:03.000','2026-12-12 14:36:11.000',NULL,NULL);
/*!40000 ALTER TABLE `warehouse_transfers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `warehouses`
--

DROP TABLE IF EXISTS `warehouses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `warehouses` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `code` varchar(30) NOT NULL,
  `address` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `warehouses_code_key` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `warehouses`
--

LOCK TABLES `warehouses` WRITE;
/*!40000 ALTER TABLE `warehouses` DISABLE KEYS */;
INSERT INTO `warehouses` VALUES (1,'Main Warehouse','MAIN',NULL,1,'2026-12-11 11:03:59.346'),(2,'Branch Warehouse 1','BR001',NULL,1,'2026-12-11 11:03:59.346'),(3,'Branch Warehouse 2','BR002',NULL,1,'2026-12-11 11:03:59.346'),(4,'warehouses','W-456',NULL,1,'2026-12-19 10:48:13.690'),(6,'ali','ALI-089',NULL,1,'2026-12-23 11:04:18.958');
/*!40000 ALTER TABLE `warehouses` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-27 13:09:28
